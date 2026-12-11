import { NextResponse } from "next/server";
import { triggerTestAlert } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const sensorId = body?.sensorId ? String(body.sensorId) : undefined;
    const alert = await triggerTestAlert(sensorId);
    return NextResponse.json({ ok: true, alert });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao disparar alerta de teste." },
      { status: 500 }
    );
  }
}
