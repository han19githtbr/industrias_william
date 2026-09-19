import { NextResponse } from "next/server";
import { resetSimulation } from "@/lib/store";

export async function POST() {
  try {
    const state = await resetSimulation();
    return NextResponse.json(state);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao reiniciar a simulação." },
      { status: 500 }
    );
  }
}
