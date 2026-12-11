export type ScenarioId = "seco" | "chuva-leve" | "chuva-forte" | "tempestade";
export type WeatherMode = "real" | "simulacao";
export type RegionId = "rocinha-rj" | "petropolis-rj" | "vila-sahy-sp" | "morro-cruz-sc";

export interface ScenarioDef {
  id: ScenarioId;
  label: string;
  description: string;
  rainfallPerTick: [number, number]; // mm range added per tick
  color: string;
}

export type RiskLevel = "baixo" | "moderado" | "alto" | "critico";

export interface SafePoint {
  id: string;
  name: string;
  address: string;
  x: number;
  y: number;
  capacity: number;
}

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
  soilType: string;
  evacuationPoint: string;
}

export interface RegionDef {
  id: RegionId;
  name: string;
  city: string;
  state: string;
  lat: number;
  lon: number;
  elevationRange: string;
  historicalContext: string;
  historicalCriticalRain24hMm: number;
  safePoints: SafePoint[];
  zones: SensorZoneDef[];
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
  source: "simulado" | "hardware";
  lastHardwareAt: string | null;
  rssiDbm: number;
  firmwareVersion: string;
  latest: SensorReading;
  history: SensorReading[]; // recent readings for sparkline charts (bounded)
  eventConfirmed: boolean; // a landslide was "confirmed" at this zone
  criticalSince: string | null; // ISO timestamp risk became critical, for dwell-time logic
}

export type AlertChannel = "whatsapp" | "telegram" | "sms" | "sirene";

export interface DispatchResult {
  channel: AlertChannel;
  status: "enviado" | "simulado" | "erro";
  detail?: string;
}

export interface AlertDoc {
  id: string;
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
  acknowledged?: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  dispatchStatus?: DispatchResult[];
}

export interface WeatherHourPoint {
  time: string;
  precipitationMmH: number;
  precipProbPct: number;
}

export interface WeatherSnapshot {
  regionId: RegionId;
  fetchedAt: string;
  source: "open-meteo" | "fallback";
  current: {
    temperatureC: number;
    humidityPct: number;
    precipitationMmH: number;
    windKmh: number;
    weatherCode: number;
    weatherLabel: string;
  };
  hourly24h: WeatherHourPoint[];
}

export interface AlertConfigPublic {
  telegramConfigured: boolean;
  telegramChatIdMasked: string;
  webhookConfigured: boolean;
  webhookHost: string;
  enableRealDispatch: boolean;
  minLevelForDispatch: "alto" | "critico";
}

export interface AlertConfigDoc {
  telegramBotToken?: string;
  telegramChatId?: string;
  webhookUrl?: string;
  enableRealDispatch: boolean;
  minLevelForDispatch: "alto" | "critico";
}

export interface SubscriberDoc {
  id: string;
  name: string;
  zoneId: string;
  zoneName: string;
  channel: "whatsapp" | "telegram" | "sms";
  contact: string;
  householdSize: number;
  createdAt: string;
}

export interface SimulationDoc {
  _id?: string;
  tickCount: number;
  regionId: RegionId;
  weatherMode: WeatherMode;
  scenario: ScenarioId;
  lastTickAt: string; // ISO
  createdAt: string;
  sensors: SensorState[];
}

export interface ForecastZonePoint {
  hourOffset: number;
  time: string;
  precipitationMmH: number;
  riskScore: number;
  fs: number;
  soilMoisture: number;
}

export interface StateResponse {
  storageMode: "mongodb" | "local";
  simulation: {
    tickCount: number;
    regionId: RegionId;
    weatherMode: WeatherMode;
    scenario: ScenarioId;
    lastTickAt: string;
  };
  region: Omit<RegionDef, "zones">;
  weather: WeatherSnapshot;
  sensors: SensorState[];
  alerts: AlertDoc[];
  subscribersCount: number;
  alertConfig: AlertConfigPublic;
  summary: {
    total: number;
    baixo: number;
    moderado: number;
    alto: number;
    critico: number;
    eventosConfirmados: number;
    hardwareOnline: number;
  };
}
