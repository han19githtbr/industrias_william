import { ZONES, SCENARIOS } from "./zones";
import {
  SensorState,
  SensorReading,
  SimulationDoc,
  RiskLevel,
  ScenarioId,
  AlertDoc,
  AlertChannel,
} from "./types";

const HISTORY_LIMIT = 40;
const TICKS_TO_CONFIRM_EVENT = 5; // nº de ticks seguidos em "crítico" até confirmar deslizamento
const MAX_CATCHUP_TICKS = 30; // evita "explosão" de cálculo se o app ficar muito tempo sem ser aberto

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

function computeRisk(soilMoisture: number, rainfallAccum: number, tilt: number, vibration: number) {
  const moistureScore = soilMoisture;
  const rainScore = clamp((rainfallAccum / 120) * 100);
  const tiltScore = clamp((tilt / 7) * 100);
  const vibScore = clamp((vibration / 6) * 100);
  const score = moistureScore * 0.35 + rainScore * 0.3 + tiltScore * 0.25 + vibScore * 0.1;
  return Math.round(clamp(score));
}

export function createInitialSimulation(): SimulationDoc {
  const now = new Date().toISOString();
  const sensors: SensorState[] = ZONES.map((zone) => {
    const soilMoisture = rand(10, 22);
    const rainfallAccum = rand(0, 8);
    const tilt = rand(0.1, 0.6);
    const vibration = rand(0, 0.6);
    const riskScore = computeRisk(soilMoisture, rainfallAccum, tilt, vibration);
    const reading: SensorReading = {
      timestamp: now,
      soilMoisture,
      rainfallAccum,
      tilt,
      vibration,
      riskScore,
      riskLevel: riskLevelOf(riskScore),
    };
    return {
      ...zone,
      battery: rand(88, 100),
      online: true,
      latest: reading,
      history: [reading],
      eventConfirmed: false,
      criticalSince: null,
    };
  });

  return {
    tickCount: 0,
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

function levelRank(level: RiskLevel) {
  return { baixo: 0, moderado: 1, alto: 2, critico: 3 }[level];
}

function channelsFor(level: RiskLevel): AlertChannel[] {
  if (level === "critico") return ["whatsapp", "telegram", "sms", "sirene"];
  if (level === "alto") return ["whatsapp", "telegram", "sms"];
  return ["whatsapp"];
}

function stepSensor(
  sensor: SensorState,
  scenarioId: ScenarioId,
  nowIso: string,
  newAlerts: AlertDoc[]
): SensorState {
  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!;

  // Pequena chance de perda/recuperação de sinal — visual realista de IoT em campo.
  let online = sensor.online;
  if (online && Math.random() < 0.004) online = false;
  else if (!online && Math.random() < 0.25) online = true;

  if (!online) {
    return { ...sensor, online, battery: clamp(sensor.battery - rand(0, 0.05), 0, 100) };
  }

  const prev = sensor.latest;
  const slope = sensor.slope;

  const rainInput = rand(scenario.rainfallPerTick[0], scenario.rainfallPerTick[1]) * (0.7 + slope * 0.6);
  const rainfallAccum = Math.max(0, prev.rainfallAccum * 0.95 + rainInput);

  const moistureTarget = clamp(rainfallAccum * (1.0 + slope * 0.5));
  const soilMoisture = clamp(prev.soilMoisture + (moistureTarget - prev.soilMoisture) * 0.22 + rand(-1, 1));

  const tiltTarget = slope * (soilMoisture / 100) * 7;
  const tilt = Math.max(0, prev.tilt + (tiltTarget - prev.tilt) * 0.12 + rand(-0.04, 0.04));

  const riskPressure = computeRisk(soilMoisture, rainfallAccum, prev.tilt, prev.vibration);
  const vibrationBase = rand(0, 1.1);
  const vibrationSpike = riskPressure > 70 ? rand(0, 3.2) : riskPressure > 50 ? rand(0, 1) : 0;
  const vibration = Math.max(0, vibrationBase + vibrationSpike * 0.6 + prev.vibration * 0.15);

  const riskScore = computeRisk(soilMoisture, rainfallAccum, tilt, vibration);
  const riskLevel = riskLevelOf(riskScore);

  const reading: SensorReading = {
    timestamp: nowIso,
    soilMoisture,
    rainfallAccum,
    tilt,
    vibration,
    riskScore,
    riskLevel,
  };

  const history = [...sensor.history, reading].slice(-HISTORY_LIMIT);

  // battery: solar-charged during "seco"/"chuva-leve", drena mais rápido sob tempestade
  const drain = scenarioId === "tempestade" ? rand(0.05, 0.15) : rand(-0.05, 0.08);
  const battery = clamp(sensor.battery - drain, 5, 100);

  let criticalSince = sensor.criticalSince;
  let eventConfirmed = sensor.eventConfirmed;

  if (riskLevel === "critico") {
    if (!criticalSince) criticalSince = nowIso;
  } else {
    criticalSince = null;
    if (eventConfirmed && (riskLevel === "baixo" || riskLevel === "moderado")) {
      eventConfirmed = false;
    }
  }

  // Confirma "deslizamento" se ficou tempo suficiente em crítico
  if (
    !eventConfirmed &&
    criticalSince &&
    (new Date(nowIso).getTime() - new Date(criticalSince).getTime()) / 1000 >= TICKS_TO_CONFIRM_EVENT * 3
  ) {
    eventConfirmed = true;
    newAlerts.push({
      sensorId: sensor.id,
      zoneName: sensor.name,
      timestamp: nowIso,
      level: "critico",
      riskScore,
      kind: "evento-confirmado",
      message: `Deslizamento confirmado em ${sensor.name}. Equipes de resgate e Defesa Civil acionadas.`,
      channels: ["whatsapp", "telegram", "sms", "sirene"],
      recipients: Math.round(sensor.households * rand(0.85, 1)),
    });
  }

  // Alerta de mudança de nível (subindo para alto/crítico, ou normalização vindo de cima)
  const prevLevel = prev.riskLevel;
  if (levelRank(riskLevel) > levelRank(prevLevel) && (riskLevel === "alto" || riskLevel === "critico")) {
    newAlerts.push({
      sensorId: sensor.id,
      zoneName: sensor.name,
      timestamp: nowIso,
      level: riskLevel,
      riskScore,
      kind: "alerta",
      message:
        riskLevel === "critico"
          ? `Risco CRÍTICO de deslizamento em ${sensor.name}. Recomenda-se evacuação preventiva imediata.`
          : `Risco ALTO de deslizamento em ${sensor.name}. Monitoramento intensificado.`,
      channels: channelsFor(riskLevel),
      recipients: Math.round(sensor.households * rand(0.6, 0.95)),
    });
  } else if (
    levelRank(riskLevel) < levelRank(prevLevel) &&
    (prevLevel === "alto" || prevLevel === "critico") &&
    (riskLevel === "baixo" || riskLevel === "moderado")
  ) {
    newAlerts.push({
      sensorId: sensor.id,
      zoneName: sensor.name,
      timestamp: nowIso,
      level: riskLevel,
      riskScore,
      kind: "normalizacao",
      message: `Risco normalizado em ${sensor.name}. Situação sob controle.`,
      channels: ["whatsapp", "telegram"],
      recipients: Math.round(sensor.households * rand(0.3, 0.6)),
    });
  }

  return {
    ...sensor,
    online,
    battery,
    latest: reading,
    history,
    criticalSince,
    eventConfirmed,
  };
}

export function advanceSimulation(
  sim: SimulationDoc,
  ticksElapsed: number,
  targetScenario?: ScenarioId
): AdvanceResult {
  const ticks = Math.max(0, Math.min(ticksElapsed, MAX_CATCHUP_TICKS));
  const scenario = targetScenario ?? sim.scenario;
  const newAlerts: AlertDoc[] = [];

  let sensors = sim.sensors;
  let nowIso = sim.lastTickAt;

  for (let i = 0; i < ticks; i++) {
    nowIso = new Date(new Date(nowIso).getTime() + 3000).toISOString();
    sensors = sensors.map((s) => stepSensor(s, scenario, nowIso, newAlerts));
  }

  return {
    simulation: {
      ...sim,
      scenario,
      tickCount: sim.tickCount + ticks,
      lastTickAt: ticks > 0 ? new Date().toISOString() : sim.lastTickAt,
      sensors,
    },
    newAlerts,
  };
}

export function summarize(sensors: SensorState[]) {
  const summary = { total: sensors.length, baixo: 0, moderado: 0, alto: 0, critico: 0, eventosConfirmados: 0 };
  for (const s of sensors) {
    summary[s.latest.riskLevel]++;
    if (s.eventConfirmed) summary.eventosConfirmados++;
  }
  return summary;
}
