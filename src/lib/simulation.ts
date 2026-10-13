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
import { safetyFactor, caineThreshold, failureProbability, forecastFailure, DT_H } from "./science";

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

function computeRisk(fs: number, thresholdRatio: number, tiltRate: number) {
  // Ensemble: probabilidade de ruptura (FS) + excedência do limiar de chuva + aceleração do movimento.
  const score =
    100 * (0.7 * failureProbability(fs) + 0.2 * clamp(thresholdRatio / 1.5, 0, 1) + 0.1 * clamp(tiltRate / 3, 0, 1));
  return Math.round(clamp(score));
}

export function createInitialSimulation(): SimulationDoc {
  const now = new Date().toISOString();
  const sensors: SensorState[] = ZONES.map((zone) => {
    const soilMoisture = rand(10, 22);
    const { fs, u } = safetyFactor(zone, soilMoisture / 100);
    const tiltRate = rand(0.02, 0.08);
    const riskScore = computeRisk(fs, 0, tiltRate);
    const reading: SensorReading = {
      timestamp: now,
      soilMoisture,
      rainfallAccum: rand(0, 8),
      tilt: rand(0.1, 0.6),
      vibration: rand(0, 0.6),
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

  const rawRain = rand(scenario.rainfallPerTick[0], scenario.rainfallPerTick[1]);
  const intensity = rawRain / DT_H; // mm/h (1 ciclo = 5 min simulados)
  const rainInput = rawRain * (0.7 + slope * 0.6);
  const rainfallAccum = Math.max(0, prev.rainfallAccum * 0.95 + rainInput);

  const moistureTarget = clamp(rainfallAccum * (1.0 + slope * 0.5));
  const soilMoisture = clamp(prev.soilMoisture + (moistureTarget - prev.soilMoisture) * 0.22 + rand(-1, 1));

  // Limiar intensidade-duração (Caine, 1980)
  const rainDurH = intensity >= 1 ? prev.rainDurH + DT_H : prev.rainDurH * 0.8;
  const thresholdRatio = intensity >= 1 ? intensity / caineThreshold(rainDurH) : 0;

  // Talude infinito: FS e poropressão a partir da saturação do solo
  const { fs, u: porePressure } = safetyFactor(sensor, soilMoisture / 100);

  // Fluência: abaixo de FS ~1,15 o movimento acelera (Voight: dv/dt = A·v², logo 1/v cai linearmente)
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

  const riskScore = computeRisk(fs, thresholdRatio, tiltRate);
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
          ? `Risco CRÍTICO de deslizamento em ${sensor.name}. Recomenda-se evacuação preventiva imediata.${ttfMin ? ` Ruptura estimada em ~${ttfMin} min.` : ""}`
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
