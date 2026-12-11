import { NextResponse } from "next/server";
import { acknowledgeAlert } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const alertId = String(body?.alertId || "").trim();
    if (!alertId) {
      return NextResponse.json({ error: "alertId é obrigatório." }, { status: 400 });
    }
    const acknowledgedBy = String(body?.acknowledgedBy || "Operador Central").slice(0, 50);
    const alerts = await acknowledgeAlert(alertId, acknowledgedBy);
    return NextResponse.json({ ok: true, alerts });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao reconhecer alerta." },
      { status: 500 }
    );
  }
}
