import { NextResponse } from "next/server";
import { setScenario } from "@/lib/store";
import { ScenarioId } from "@/lib/types";

const VALID: ScenarioId[] = ["seco", "chuva-leve", "chuva-forte", "tempestade"];

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const scenario = body?.scenario as ScenarioId;
    if (!VALID.includes(scenario)) {
      return NextResponse.json({ error: "Cenário inválido." }, { status: 400 });
    }
    const state = await setScenario(scenario);
    return NextResponse.json(state);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao atualizar o cenário." },
      { status: 500 }
    );
  }
}
