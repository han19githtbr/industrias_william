export type ScenarioId = "seco" | "chuva-leve" | "chuva-forte" | "tempestade";

export interface ScenarioDef {
  id: ScenarioId;
  label: string;
  description: string;
  rainfallPerTick: [number, number]; // mm range added per tick
  color: string;
}

export type RiskLevel = "baixo" | "moderado" | "alto" | "critico";

export interface SensorZoneDef {
  id: string;
  name: string;
  description: string;
  /** position on the schematic terrain map, in percentage (0-100) */
  x: number;
  y: number;
  /** elevation factor 0-1, higher = steeper slope = more vulnerable */
  slope: number;
  households: number;
  /** parâmetros geotécnicos do talude (modelo de talude infinito) */
  slopeDeg: number;
  depth: number;
  cohesion: number;
  friction: number;
}

export interface SensorReading {
  timestamp: string; // ISO
  soilMoisture: number; // %
  rainfallAccum: number; // mm accumulated (rolling window)
  tilt: number; // degrees deviation from baseline
  vibration: number; // mm/s
  fs: number; // fator de segurança (talude infinito)
  porePressure: number; // kPa
  intensity: number; // mm/h
  rainDurH: number; // duração do evento de chuva (h)
  thresholdRatio: number; // intensidade / limiar de Caine
  tiltRate: number; // °/h
  ttfMin: number | null; // ruptura estimada (min), velocidade inversa
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
}

export interface SensorState extends SensorZoneDef {
  battery: number; // %
  online: boolean;
  latest: SensorReading;
  history: SensorReading[]; // recent readings for sparkline charts (bounded)
  eventConfirmed: boolean; // a landslide was "confirmed" at this zone
  criticalSince: string | null; // ISO timestamp risk became critical, for dwell-time logic
}

export type AlertChannel = "whatsapp" | "telegram" | "sms" | "sirene";

export interface AlertDoc {
  _id?: string;
  sensorId: string;
  zoneName: string;
  timestamp: string;
  level: RiskLevel;
  riskScore: number;
  message: string;
  channels: AlertChannel[];
  recipients: number;
  kind: "alerta" | "evento-confirmado" | "normalizacao";
}

export interface SimulationDoc {
  _id?: string;
  tickCount: number;
  scenario: ScenarioId;
  lastTickAt: string; // ISO
  createdAt: string;
  sensors: SensorState[];
}

export interface StateResponse {
  simulation: {
    tickCount: number;
    scenario: ScenarioId;
    lastTickAt: string;
  };
  sensors: SensorState[];
  alerts: AlertDoc[];
  summary: {
    total: number;
    baixo: number;
    moderado: number;
    alto: number;
    critico: number;
    eventosConfirmados: number;
  };
}
