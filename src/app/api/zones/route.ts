import { NextResponse } from "next/server";
import { addCustomZone } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || !body.name) {
      return NextResponse.json({ error: "Nome da zona é obrigatório." }, { status: 400 });
    }

    const slopeDeg = Number(body.slopeDeg ?? 30);
    const depth = Number(body.depth ?? 2.0);
    const cohesion = Number(body.cohesion ?? 6);
    const friction = Number(body.friction ?? 28);
    const households = Math.max(1, Number(body.households ?? 120));

    if ([slopeDeg, depth, cohesion, friction, households].some(Number.isNaN)) {
      return NextResponse.json({ error: "Parâmetros geotécnicos inválidos." }, { status: 400 });
    }

    const state = await addCustomZone({
      name: String(body.name).slice(0, 60),
      description: String(body.description || "Zona cadastrada via Estudo de Solo B2B").slice(0, 140),
      households,
      slopeDeg: Math.max(5, Math.min(60, slopeDeg)),
      depth: Math.max(0.5, Math.min(10, depth)),
      cohesion: Math.max(0, Math.min(40, cohesion)),
      friction: Math.max(10, Math.min(45, friction)),
      soilType: String(body.soilType || "Solo residual analisado").slice(0, 60),
      evacuationPoint: String(body.evacuationPoint || "Ponto de Apoio Defesa Civil").slice(0, 80),
    });

    return NextResponse.json(state);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao criar zona monitorada." },
      { status: 500 }
    );
  }
}
