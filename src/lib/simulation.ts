import { randomUUID } from "crypto";
import { DEFAULT_REGION_ID, SCENARIOS, getRegion } from "./zones";
import {
  SensorState,
  SensorReading,
  SimulationDoc,
  RiskLevel,
  ScenarioId,
  AlertDoc,
  AlertChannel,
  RegionId,
  WeatherMode,
} from "./types";
import {
  safetyFactor,
  caineThreshold,
  computeRiskScore,
  forecastFailure,
  DT_H,
} from "./science";

const HISTORY_LIMIT = 40;
const TICKS_TO_CONFIRM_EVENT = 5;
const MAX_CATCHUP_TICKS = 30;

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function clamp(v: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

export function riskLevelOf(score: number): RiskLevel {
  if (score < 30) return "baixo";
  if (score < 55) return "moderado";
  if (score < 78) return "alto";
  return "critico";
}

function levelRank(level: RiskLevel) {
  return { baixo: 0, moderado: 1, alto: 2, critico: 3 }[level];
}

function channelsFor(level: RiskLevel): AlertChannel[] {
  if (level === "critico") return ["whatsapp", "telegram", "sms", "sirene"];
  if (level === "alto") return ["whatsapp", "telegram", "sms"];
  return ["whatsapp"];
}

export function createInitialSimulation(
  regionId: RegionId = DEFAULT_REGION_ID,
  weatherMode: WeatherMode = "simulacao"
): SimulationDoc {
  const now = new Date().toISOString();
  const region = getRegion(regionId);

  const sensors: SensorState[] = region.zones.map((zone, idx) => {
    const soilMoisture = rand(12, 24);
    const { fs, u } = safetyFactor(zone, soilMoisture / 100);
    const tiltRate = rand(0.02, 0.08);
    const riskScore = computeRiskScore(fs, 0, tiltRate);
    const reading: SensorReading = {
      timestamp: now,
      soilMoisture,
      rainfallAccum: rand(0, 8),
      tilt: rand(0.1, 0.55),
      vibration: rand(0, 0.55),
      fs,
      porePressure: u,
      intensity: 0,
      rainDurH: 0,
      thresholdRatio: 0,
      tiltRate,
      ttfMin: null,
      riskScore,
      riskLevel: riskLevelOf(riskScore),
    };
    return {
      ...zone,
      battery: rand(88, 100),
      online: true,
      source: "simulado",
      lastHardwareAt: null,
      rssiDbm: Math.round(rand(-68, -48) - idx * 1.5),
      firmwareVersion: "ESP32-S3-v1.4.2",
      latest: reading,
      history: [reading],
      eventConfirmed: false,
      criticalSince: null,
    };
  });

  return {
    tickCount: 0,
    regionId: region.id,
    weatherMode,
    scenario: "seco",
    lastTickAt: now,
    createdAt: now,
    sensors,
  };
}

interface AdvanceResult {
  simulation: SimulationDoc;
  newAlerts: AlertDoc[];
}

function evaluateTransitionAlerts(
  sensor: SensorState,
  reading: SensorReading,
  prev: SensorReading,
  nowIso: string,
  newAlerts: AlertDoc[],
  extraSubscribersForZone = 0
): { criticalSince: string | null; eventConfirmed: boolean } {
  let criticalSince = sensor.criticalSince;
  let eventConfirmed = sensor.eventConfirmed;
  const riskLevel = reading.riskLevel;

  if (riskLevel === "critico") {
    if (!criticalSince) criticalSince = nowIso;
  } else {
    criticalSince = null;
    if (eventConfirmed && (riskLevel === "baixo" || riskLevel === "moderado")) {
      eventConfirmed = false;
    }
  }

  if (
    !eventConfirmed &&
    criticalSince &&
    (new Date(nowIso).getTime() - new Date(criticalSince).getTime()) / 1000 >= TICKS_TO_CONFIRM_EVENT * 3
  ) {
    eventConfirmed = true;
    newAlerts.push({
      id: randomUUID(),
      sensorId: sensor.id,
      zoneName: sensor.name,
      timestamp: nowIso,
      level: "critico",
      riskScore: reading.riskScore,
      kind: "evento-confirmado",
      message: `Deslizamento confirmado em ${sensor.name}. Equipes de resgate e Defesa Civil acionadas. Ponto de apoio: ${sensor.evacuationPoint}.`,
      channels: ["whatsapp", "telegram", "sms", "sirene"],
      recipients: Math.round(sensor.households * rand(0.85, 1)) + extraSubscribersForZone,
      acknowledged: false,
    });
  }

  const prevLevel = prev.riskLevel;
  if (levelRank(riskLevel) > levelRank(prevLevel) && (riskLevel === "alto" || riskLevel === "critico")) {
    newAlerts.push({
      id: randomUUID(),
      sensorId: sensor.id,
      zoneName: sensor.name,
      timestamp: nowIso,
      level: riskLevel,
      riskScore: reading.riskScore,
      kind: "alerta",
      message:
        riskLevel === "critico"
          ? `Risco CRÍTICO em ${sensor.name}. Evacuação preventiva imediata para ${sensor.evacuationPoint}.${reading.ttfMin ? ` Ruptura estimada em ~${reading.ttfMin} min.` : ""}`
          : `Risco ALTO em ${sensor.name}. Monitoramento intensificado e moradores em estado de atenção.`,
      channels: channelsFor(riskLevel),
      recipients: Math.round(sensor.households * rand(0.6, 0.95)) + extraSubscribersForZone,
      acknowledged: false,
    });
  } else if (
    levelRank(riskLevel) < levelRank(prevLevel) &&
    (prevLevel === "alto" || prevLevel === "critico") &&
    (riskLevel === "baixo" || riskLevel === "moderado")
  ) {
    newAlerts.push({
      id: randomUUID(),
      sensorId: sensor.id,
      zoneName: sensor.name,
      timestamp: nowIso,
      level: riskLevel,
      riskScore: reading.riskScore,
      kind: "normalizacao",
      message: `Risco normalizado em ${sensor.name}. Situação sob controle.`,
      channels: ["whatsapp", "telegram"],
      recipients: Math.round(sensor.households * rand(0.3, 0.6)) + extraSubscribersForZone,
      acknowledged: false,
    });
  }

  return { criticalSince, eventConfirmed };
}

function stepSensor(
  sensor: SensorState,
  scenarioId: ScenarioId,
  weatherMode: WeatherMode,
  realPrecipitationMmH: number | undefined,
  nowIso: string,
  newAlerts: AlertDoc[],
  subscribersByZone: Record<string, number>
): SensorState {
  // Se recebeu pacote real do hardware ESP32-S3 nos últimos 15s, não sobrescreve com leitura sintética
  if (
    sensor.source === "hardware" &&
    sensor.lastHardwareAt &&
    new Date(nowIso).getTime() - new Date(sensor.lastHardwareAt).getTime() < 15_000
  ) {
    return sensor;
  }

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];

  let online = sensor.online;
  if (online && Math.random() < 0.004) online = false;
  else if (!online && Math.random() < 0.25) online = true;

  if (!online) {
    return { ...sensor, online, battery: clamp(sensor.battery - rand(0, 0.05), 0, 100) };
  }

  const prev = sensor.latest;
  const slope = sensor.slope;

  // Em modo "real", converte precipitação horária (mm/h) para mm por tick (~5 min simulados)
  const rawRain =
    weatherMode === "real" && typeof realPrecipitationMmH === "number"
      ? Math.max(0, realPrecipitationMmH * DT_H * rand(0.85, 1.18))
      : rand(scenario.rainfallPerTick[0], scenario.rainfallPerTick[1]);

  const intensity = rawRain / DT_H;
  const rainInput = rawRain * (0.7 + slope * 0.6);
  const rainfallAccum = Math.max(0, prev.rainfallAccum * 0.95 + rainInput);

  const moistureTarget = clamp(rainfallAccum * (1.0 + slope * 0.5));
  const soilMoisture = clamp(prev.soilMoisture + (moistureTarget - prev.soilMoisture) * 0.22 + rand(-1, 1));

  const rainDurH = intensity >= 1 ? prev.rainDurH + DT_H : prev.rainDurH * 0.8;
  const thresholdRatio = intensity >= 1 ? intensity / caineThreshold(rainDurH) : 0;

  const { fs, u: porePressure } = safetyFactor(sensor, soilMoisture / 100);

  let tiltRate: number;
  if (fs < 1.15) {
    const v = Math.max(prev.tiltRate, 0.1);
    tiltRate = Math.min(30, v + 5 * v * v * DT_H);
  } else {
    tiltRate = prev.tiltRate * 0.6 + rand(0.01, 0.06) + 0.12 * clamp(1.6 - fs, 0, 1);
  }
  const tilt = Math.max(0, prev.tilt * 0.98 + tiltRate * DT_H);

  const vibrationBase = rand(0, 1.1);
  const vibrationSpike = prev.riskScore > 70 ? rand(0, 3.2) : prev.riskScore > 50 ? rand(0, 1) : 0;
  const vibration = Math.max(0, vibrationBase + vibrationSpike * 0.6 + prev.vibration * 0.15);

  const riskScore = computeRiskScore(fs, thresholdRatio, tiltRate);
  const riskLevel = riskLevelOf(riskScore);

  const ttfMin = forecastFailure(
    [...sensor.history.slice(-7), { tiltRate } as SensorReading].map((r, i, arr) => ({
      t: (i - (arr.length - 1)) * DT_H,
      v: r.tiltRate,
    }))
  );

  const reading: SensorReading = {
    timestamp: nowIso,
    soilMoisture,
    rainfallAccum,
    tilt,
    vibration,
    fs,
    porePressure,
    intensity,
    rainDurH,
    thresholdRatio,
    tiltRate,
    ttfMin,
    riskScore,
    riskLevel,
  };

  const history = [...sensor.history, reading].slice(-HISTORY_LIMIT);

  const drain = scenarioId === "tempestade" ? rand(0.05, 0.15) : rand(-0.05, 0.08);
  const battery = clamp(sensor.battery - drain, 5, 100);
  const rssiDbm = Math.round(clamp(sensor.rssiDbm + rand(-2, 2), -92, -38));

  const { criticalSince, eventConfirmed } = evaluateTransitionAlerts(
    sensor,
    reading,
    prev,
    nowIso,
    newAlerts,
    subscribersByZone[sensor.id] ?? 0
  );

  return {
    ...sensor,
    source: "simulado",
    online,
    battery,
    rssiDbm,
    latest: reading,
    history,
    criticalSince,
    eventConfirmed,
  };
}

export function advanceSimulation(
  sim: SimulationDoc,
  ticksElapsed: number,
  options?: {
    targetScenario?: ScenarioId;
    weatherMode?: WeatherMode;
    realPrecipitationMmH?: number;
    subscribersByZone?: Record<string, number>;
  }
): AdvanceResult {
  const ticks = Math.max(0, Math.min(ticksElapsed, MAX_CATCHUP_TICKS));
  const scenario = options?.targetScenario ?? sim.scenario;
  const weatherMode = options?.weatherMode ?? sim.weatherMode ?? "simulacao";
  const subscribersByZone = options?.subscribersByZone ?? {};
  const newAlerts: AlertDoc[] = [];

  let sensors = sim.sensors;
  let nowIso = sim.lastTickAt;

  for (let i = 0; i < ticks; i++) {
    nowIso = new Date(new Date(nowIso).getTime() + 3000).toISOString();
    sensors = sensors.map((s) =>
      stepSensor(s, scenario, weatherMode, options?.realPrecipitationMmH, nowIso, newAlerts, subscribersByZone)
    );
  }

  return {
    simulation: {
      ...sim,
      scenario,
      weatherMode,
      tickCount: sim.tickCount + ticks,
      lastTickAt: ticks > 0 ? new Date().toISOString() : sim.lastTickAt,
      sensors,
    },
    newAlerts,
  };
}

export interface HardwareTelemetryInput {
  sensorId: string;
  soilMoisture: number;
  rainfallMm?: number;
  tiltDeg: number;
  vibrationMmS: number;
  batteryPct?: number;
  rssiDbm?: number;
  firmwareVersion?: string;
}

/** Processa um pacote real vindo de um nó ESP32-S3-WROOM-1 via POST /api/telemetry. */
export function applyHardwareTelemetry(
  sim: SimulationDoc,
  input: HardwareTelemetryInput,
  subscribersByZone: Record<string, number> = {}
): { simulation: SimulationDoc; sensor: SensorState; newAlerts: AlertDoc[] } {
  const idx = sim.sensors.findIndex((s) => s.id === input.sensorId);
  if (idx === -1) {
    throw new Error(`Sensor '${input.sensorId}' não encontrado nesta região.`);
  }

  const sensor = sim.sensors[idx];
  const prev = sensor.latest;
  const nowIso = new Date().toISOString();

  const soilMoisture = clamp(input.soilMoisture, 0, 100);
  const rainInput = Math.max(0, input.rainfallMm ?? 0);
  const intensity = rainInput / DT_H;
  const rainfallAccum = Math.max(0, prev.rainfallAccum * 0.96 + rainInput);
  const rainDurH = intensity >= 1 ? prev.rainDurH + DT_H : prev.rainDurH * 0.85;
  const thresholdRatio = intensity >= 1 ? intensity / caineThreshold(rainDurH) : 0;

  const { fs, u: porePressure } = safetyFactor(sensor, soilMoisture / 100);
  const tilt = Math.max(0, input.tiltDeg);
  const tiltRate = Math.max(0, Math.abs(tilt - prev.tilt) / DT_H);
  const vibration = Math.max(0, input.vibrationMmS);

  const riskScore = computeRiskScore(fs, thresholdRatio, tiltRate);
  const riskLevel = riskLevelOf(riskScore);

  const ttfMin = forecastFailure(
    [...sensor.history.slice(-7), { tiltRate } as SensorReading].map((r, i, arr) => ({
      t: (i - (arr.length - 1)) * DT_H,
      v: r.tiltRate,
    }))
  );

  const reading: SensorReading = {
    timestamp: nowIso,
    soilMoisture,
    rainfallAccum,
    tilt,
    vibration,
    fs,
    porePressure,
    intensity,
    rainDurH,
    thresholdRatio,
    tiltRate,
    ttfMin,
    riskScore,
    riskLevel,
  };

  const newAlerts: AlertDoc[] = [];
  const { criticalSince, eventConfirmed } = evaluateTransitionAlerts(
    sensor,
    reading,
    prev,
    nowIso,
    newAlerts,
    subscribersByZone[sensor.id] ?? 0
  );

  const updatedSensor: SensorState = {
    ...sensor,
    online: true,
    source: "hardware",
    lastHardwareAt: nowIso,
    battery: input.batteryPct !== undefined ? clamp(input.batteryPct, 0, 100) : sensor.battery,
    rssiDbm: input.rssiDbm ?? sensor.rssiDbm,
    firmwareVersion: input.firmwareVersion ?? sensor.firmwareVersion,
    latest: reading,
    history: [...sensor.history, reading].slice(-HISTORY_LIMIT),
    criticalSince,
    eventConfirmed,
  };

  const sensors = [...sim.sensors];
  sensors[idx] = updatedSensor;

  return {
    simulation: {
      ...sim,
      tickCount: sim.tickCount + 1,
      lastTickAt: nowIso,
      sensors,
    },
    sensor: updatedSensor,
    newAlerts,
  };
}

export function summarize(sensors: SensorState[]) {
  const summary = {
    total: sensors.length,
    baixo: 0,
    moderado: 0,
    alto: 0,
    critico: 0,
    eventosConfirmados: 0,
    hardwareOnline: 0,
  };
  for (const s of sensors) {
    summary[s.latest.riskLevel]++;
    if (s.eventConfirmed) summary.eventosConfirmados++;
    if (s.source === "hardware" && s.online) summary.hardwareOnline++;
  }
  return summary;
}
