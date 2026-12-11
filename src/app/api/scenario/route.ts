import { NextResponse } from "next/server";
import { setRegion, setScenario, setWeatherMode } from "@/lib/store";
import { RegionId, ScenarioId, WeatherMode } from "@/lib/types";

const VALID_SCENARIOS: ScenarioId[] = ["seco", "chuva-leve", "chuva-forte", "tempestade"];
const VALID_MODES: WeatherMode[] = ["real", "simulacao"];
const VALID_REGIONS: RegionId[] = ["rocinha-rj", "petropolis-rj", "vila-sahy-sp", "morro-cruz-sc"];

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));

    if (body?.regionId) {
      const regionId = body.regionId as RegionId;
      if (!VALID_REGIONS.includes(regionId)) {
        return NextResponse.json({ error: "Região inválida." }, { status: 400 });
      }
      const state = await setRegion(regionId);
      return NextResponse.json(state);
    }

    if (body?.weatherMode && !body?.scenario) {
      const weatherMode = body.weatherMode as WeatherMode;
      if (!VALID_MODES.includes(weatherMode)) {
        return NextResponse.json({ error: "Modo climático inválido." }, { status: 400 });
      }
      const state = await setWeatherMode(weatherMode);
      return NextResponse.json(state);
    }

    const scenario = body?.scenario as ScenarioId;
    if (!VALID_SCENARIOS.includes(scenario)) {
      return NextResponse.json({ error: "Cenário inválido." }, { status: 400 });
    }
    const weatherMode = VALID_MODES.includes(body?.weatherMode) ? (body.weatherMode as WeatherMode) : undefined;
    const state = await setScenario(scenario, weatherMode);
    return NextResponse.json(state);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao atualizar o cenário." },
      { status: 500 }
    );
  }
}
