import { RegionId, WeatherSnapshot } from "./types";
import { getRegion } from "./zones";

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<RegionId, { expiresAt: number; data: WeatherSnapshot }>();

function weatherCodeLabel(code: number): string {
  if (code === 0) return "Céu limpo";
  if (code <= 3) return "Parcialmente nublado";
  if (code <= 48) return "Nevoeiro / Neblina";
  if (code <= 55) return "Chuvisco";
  if (code <= 65) return "Chuva contínua";
  if (code <= 67) return "Chuva intensa";
  if (code <= 82) return "Pancadas de chuva";
  if (code >= 95) return "Tempestade elétrica";
  return "Instável";
}

function buildFallbackWeather(regionId: RegionId): WeatherSnapshot {
  const now = new Date();
  const hourly24h = Array.from({ length: 24 }, (_, i) => {
    const t = new Date(now.getTime() + i * 3600_000).toISOString();
    return { time: t, precipitationMmH: 0.2, precipProbPct: 20 };
  });
  return {
    regionId,
    fetchedAt: now.toISOString(),
    source: "fallback",
    current: {
      temperatureC: 24,
      humidityPct: 74,
      precipitationMmH: 0.2,
      windKmh: 11,
      weatherCode: 2,
      weatherLabel: "Parcialmente nublado (offline)",
    },
    hourly24h,
  };
}

export async function fetchRegionWeather(regionId: RegionId): Promise<WeatherSnapshot> {
  const cached = cache.get(regionId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const region = getRegion(regionId);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${region.lat}&longitude=${region.lon}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
    `&hourly=precipitation,precipitation_probability&forecast_hours=24&timezone=America%2FSao_Paulo`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const json = await res.json();

    const cur = json.current ?? {};
    const hourly = json.hourly ?? {};
    const times: string[] = Array.isArray(hourly.time) ? hourly.time : [];
    const precips: number[] = Array.isArray(hourly.precipitation) ? hourly.precipitation : [];
    const probs: number[] = Array.isArray(hourly.precipitation_probability) ? hourly.precipitation_probability : [];

    const snapshot: WeatherSnapshot = {
      regionId,
      fetchedAt: new Date().toISOString(),
      source: "open-meteo",
      current: {
        temperatureC: Number(cur.temperature_2m ?? 24),
        humidityPct: Number(cur.relative_humidity_2m ?? 70),
        precipitationMmH: Math.max(0, Number(cur.precipitation ?? 0)),
        windKmh: Number(cur.wind_speed_10m ?? 8),
        weatherCode: Number(cur.weather_code ?? 0),
        weatherLabel: weatherCodeLabel(Number(cur.weather_code ?? 0)),
      },
      hourly24h: times.slice(0, 24).map((t, idx) => ({
        time: t,
        precipitationMmH: Math.max(0, Number(precips[idx] ?? 0)),
        precipProbPct: Math.max(0, Math.min(100, Number(probs[idx] ?? 0))),
      })),
    };

    cache.set(regionId, { expiresAt: Date.now() + CACHE_TTL_MS, data: snapshot });
    return snapshot;
  } catch {
    const fallback = buildFallbackWeather(regionId);
    cache.set(regionId, { expiresAt: Date.now() + 60_000, data: fallback });
    return fallback;
  }
}
