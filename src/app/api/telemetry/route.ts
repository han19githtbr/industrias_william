import { NextResponse } from "next/server";
import { ingestHardwareTelemetry } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    endpoint: "/api/telemetry",
    method: "POST",
    hardware: "ESP32-S3-WROOM-1",
    examplePayload: {
      sensorId: "z1",
      soilMoisture: 72.5,
      rainfallMm: 3.8,
      tiltDeg: 2.15,
      vibrationMmS: 1.85,
      batteryPct: 86,
      rssiDbm: -61,
      firmwareVersion: "ESP32-S3-v1.4.2",
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
    }

    const expectedKey = process.env.IOT_API_KEY;
    if (expectedKey && req.headers.get("x-api-key") !== expectedKey && body.apiKey !== expectedKey) {
      return NextResponse.json({ error: "API Key IoT inválida." }, { status: 401 });
    }

    const sensorId = String(body.sensorId || "").trim();
    const soilMoisture = Number(body.soilMoisture);
    const tiltDeg = Number(body.tiltDeg);
    const vibrationMmS = Number(body.vibrationMmS);

    if (!sensorId || Number.isNaN(soilMoisture) || Number.isNaN(tiltDeg) || Number.isNaN(vibrationMmS)) {
      return NextResponse.json(
        { error: "Campos obrigatórios: sensorId, soilMoisture, tiltDeg, vibrationMmS." },
        { status: 400 }
      );
    }

    const state = await ingestHardwareTelemetry({
      sensorId,
      soilMoisture,
      rainfallMm: body.rainfallMm !== undefined ? Number(body.rainfallMm) : 0,
      tiltDeg,
      vibrationMmS,
      batteryPct: body.batteryPct !== undefined ? Number(body.batteryPct) : undefined,
      rssiDbm: body.rssiDbm !== undefined ? Number(body.rssiDbm) : undefined,
      firmwareVersion: typeof body.firmwareVersion === "string" ? body.firmwareVersion : undefined,
    });

    return NextResponse.json({ ok: true, state });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao processar telemetria." },
      { status: 400 }
    );
  }
}
