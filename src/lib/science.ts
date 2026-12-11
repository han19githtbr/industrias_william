import { ForecastZonePoint, SensorState, WeatherHourPoint } from "./types";

// Núcleo físico do motor de simulação. Modelos clássicos de geotecnia/hidrologia:
//  - Talude infinito com poropressão (Skempton & DeLory, 1957; Iverson, 2000)
//  - Limiar intensidade-duração de chuva (Caine, 1980)
//  - Previsão de ruptura pela velocidade inversa (Fukuzono, 1985; Voight, 1989)
export const GAMMA = 18; // peso específico do solo, kN/m³
export const GAMMA_W = 9.81; // peso específico da água, kN/m³
export const DT_H = 5 / 60; // 1 ciclo da simulação = 5 min simulados

const rad = (d: number) => (d * Math.PI) / 180;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const clamp = (v: number, min = 0, max = 100) => Math.max(min, Math.min(max, v));

export interface SlopeParams {
  slopeDeg: number; // inclinação β
  depth: number; // espessura do solo z (m)
  cohesion: number; // c' (kPa)
  friction: number; // φ' (graus)
}

/** FS = [c' + c_s + (γ z cos²β − u) tanφ'] / (γ z sinβ cosβ),  u = m γw z cos²β. */
export function safetyFactor(p: SlopeParams, saturation: number) {
  const b = rad(p.slopeDeg);
  const m = clamp01(saturation);
  const cos2 = Math.cos(b) ** 2;
  const u = m * GAMMA_W * p.depth * cos2; // poropressão na base (kPa)
  const suction = 8 * (1 - m); // coesão aparente por sucção matricial (kPa), simplificada
  const resisting = p.cohesion + suction + (GAMMA * p.depth * cos2 - u) * Math.tan(rad(p.friction));
  const driving = GAMMA * p.depth * Math.sin(b) * Math.cos(b);
  return { fs: resisting / Math.max(driving, 0.01), u };
}

/** Probabilidade de ruptura (logística centrada em FS = 1,15 para cobrir incertezas dos parâmetros). */
export const failureProbability = (fs: number) => 1 / (1 + Math.exp(10 * (fs - 1.15)));

/** Limiar de Caine (1980): I = 14,82 · D^-0,39  (I em mm/h, D em horas). */
export const caineThreshold = (durationH: number) => 14.82 * Math.pow(Math.max(durationH, 0.25), -0.39);

export function computeRiskScore(fs: number, thresholdRatio: number, tiltRate: number) {
  const score =
    100 * (0.7 * failureProbability(fs) + 0.2 * clamp(thresholdRatio / 1.5, 0, 1) + 0.1 * clamp(tiltRate / 3, 0, 1));
  return Math.round(clamp(score));
}

/** Velocidade inversa: regressão de 1/v × t; o zero da reta é o instante estimado de ruptura. Retorna minutos. */
export function forecastFailure(points: { t: number; v: number }[]): number | null {
  const pts = points.filter((p) => p.v > 0.1);
  if (pts.length < 5) return null;
  const n = pts.length;
  if (pts[n - 1].v < 0.5) return null; // só prevê quando o movimento já é significativo (≥ 0,5°/h)
  const xs = pts.map((p) => p.t);
  const ys = pts.map((p) => 1 / p.v);
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  if (sxx === 0 || syy === 0) return null;
  const slope = sxy / sxx;
  const r2 = (sxy * sxy) / (sxx * syy);
  if (slope >= 0 || r2 < 0.8) return null;
  const tf = mx - my / slope; // 1/v = 0
  const minutes = (tf - xs[n - 1]) * 60;
  return minutes >= 0 && minutes < 600 ? Math.round(minutes) : null;
}

/** Projeta a evolução de umidade, FS e score de risco nas próximas 24h a partir da previsão horária de chuva. */
export function projectZone24h(sensor: SensorState, hourly: WeatherHourPoint[], rainMultiplier = 1): ForecastZonePoint[] {
  let rainAccum = sensor.latest.rainfallAccum;
  let moisture = sensor.latest.soilMoisture;
  let durH = sensor.latest.rainDurH;
  let tiltRate = sensor.latest.tiltRate;

  return hourly.slice(0, 24).map((h, idx) => {
    const precip = h.precipitationMmH * rainMultiplier;
    // Decaimento por drenagem + nova entrada por hora
    rainAccum = Math.max(0, rainAccum * 0.82 + precip * (0.7 + sensor.slope * 0.55));
    const moistureTarget = clamp(rainAccum * (1.0 + sensor.slope * 0.45));
    moisture = clamp(moisture + (moistureTarget - moisture) * 0.48);

    durH = precip >= 1 ? durH + 1 : durH * 0.72;
    const thresholdRatio = precip >= 1 ? precip / caineThreshold(durH) : 0;
    const { fs } = safetyFactor(sensor, moisture / 100);
    tiltRate = fs < 1.15 ? Math.min(20, Math.max(tiltRate, 0.2) * 1.45) : Math.max(0.03, tiltRate * 0.7);

    return {
      hourOffset: idx + 1,
      time: h.time,
      precipitationMmH: Number(precip.toFixed(1)),
      riskScore: computeRiskScore(fs, thresholdRatio, tiltRate),
      fs: Number(fs.toFixed(2)),
      soilMoisture: Math.round(moisture),
    };
  });
}
