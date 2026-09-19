import { NextResponse } from "next/server";
import { getCurrentState } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getCurrentState();
    return NextResponse.json(state);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro desconhecido ao ler o estado da simulação." },
      { status: 500 }
    );
  }
}
