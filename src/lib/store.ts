import { randomUUID } from "crypto";
import { getCollections, isMongoConfigured } from "./mongodb";
import { readLocalDb, writeLocalDb } from "./localStore";
import {
  createInitialSimulation,
  advanceSimulation,
  summarize,
  applyHardwareTelemetry,
  HardwareTelemetryInput,
  riskLevelOf,
} from "./simulation";
import { safetyFactor, computeRiskScore } from "./science";
import { fetchRegionWeather } from "./weather";
import { DEFAULT_REGION_ID, getRegion } from "./zones";
import { dispatchAlertNotifications, maskAlertConfig } from "./alerts";
import {
  SimulationDoc,
  AlertDoc,
  StateResponse,
  ScenarioId,
  RegionId,
  WeatherMode,
  SubscriberDoc,
  AlertConfigDoc,
  SensorZoneDef,
  SensorState,
} from "./types";

const SIM_ID = "sim-1";
const CFG_ID = "alert-cfg-1";
const TICK_MS = 3000;
const ALERTS_LIMIT = 40;

async function shouldUseMongo(): Promise<boolean> {
  if (!isMongoConfigured()) return false;
  try {
    await getCollections();
    return true;
  } catch {
    return false;
  }
}

function normalizeSim(sim: SimulationDoc | null): SimulationDoc | null {
  if (!sim) return null;
  if (!sim.sensors?.[0]?.latest?.fs) return null;
  if (!sim.regionId) sim.regionId = DEFAULT_REGION_ID;
  if (!sim.weatherMode) sim.weatherMode = "simulacao";
  for (const s of sim.sensors) {
    if (!s.source) s.source = "simulado";
    if (!s.firmwareVersion) s.firmwareVersion = "ESP32-S3-v1.4.2";
    if (typeof s.rssiDbm !== "number") s.rssiDbm = -58;
    if (!s.soilType) s.soilType = "Solo residual";
    if (!s.evacuationPoint) s.evacuationPoint = "Ponto de Apoio Defesa Civil";
  }
  return sim;
}

async function loadRawData(): Promise<{
  mode: "mongodb" | "local";
  sim: SimulationDoc;
  alerts: AlertDoc[];
  subscribers: SubscriberDoc[];
  alertConfig: AlertConfigDoc;
}> {
  if (await shouldUseMongo()) {
    const { simulation, alerts, subscribers, config } = await getCollections();
    const doc = await simulation.findOne({ _id: SIM_ID });
    let sim: SimulationDoc | null = null;
    if (doc) {
      const { _id, ...rest } = doc;
      void _id;
      sim = normalizeSim(rest as unknown as SimulationDoc);
    }
    if (!sim) {
      sim = createInitialSimulation();
      await simulation.replaceOne({ _id: SIM_ID }, { _id: SIM_ID, ...sim }, { upsert: true });
    }

    const alertDocs = await alerts.find({}).sort({ timestamp: -1 }).limit(ALERTS_LIMIT).toArray();
    const mappedAlerts: AlertDoc[] = alertDocs.map((d) => ({
      id: (d.id as string) || String(d._id || randomUUID()),
      sensorId: d.sensorId as string,
      zoneName: d.zoneName as string,
      timestamp: d.timestamp as string,
      level: d.level as AlertDoc["level"],
      riskScore: d.riskScore as number,
      message: d.message as string,
      channels: d.channels as AlertDoc["channels"],
      recipients: d.recipients as number,
      kind: d.kind as AlertDoc["kind"],
      acknowledged: Boolean(d.acknowledged),
      acknowledgedAt: d.acknowledgedAt as string | undefined,
      acknowledgedBy: d.acknowledgedBy as string | undefined,
      dispatchStatus: d.dispatchStatus as AlertDoc["dispatchStatus"],
    }));

    const subDocs = await subscribers.find({}).sort({ createdAt: -1 }).toArray();
    const mappedSubs: SubscriberDoc[] = subDocs.map((s) => ({
      id: (s.id as string) || String(s._id),
      name: s.name as string,
      zoneId: s.zoneId as string,
      zoneName: s.zoneName as string,
      channel: s.channel as SubscriberDoc["channel"],
      contact: s.contact as string,
      householdSize: Number(s.householdSize ?? 1),
      createdAt: s.createdAt as string,
    }));

    const cfgDoc = await config.findOne({ _id: CFG_ID });
    const alertConfig: AlertConfigDoc = cfgDoc
      ? {
          telegramBotToken: cfgDoc.telegramBotToken as string | undefined,
          telegramChatId: cfgDoc.telegramChatId as string | undefined,
          webhookUrl: cfgDoc.webhookUrl as string | undefined,
          enableRealDispatch: Boolean(cfgDoc.enableRealDispatch),
          minLevelForDispatch: (cfgDoc.minLevelForDispatch as "alto" | "critico") || "alto",
        }
      : { enableRealDispatch: false, minLevelForDispatch: "alto" };

    return { mode: "mongodb", sim, alerts: mappedAlerts, subscribers: mappedSubs, alertConfig };
  }

  const db = await readLocalDb();
  let sim = normalizeSim(db.simulation);
  if (!sim) {
    sim = createInitialSimulation();
    await writeLocalDb((cur) => ({ ...cur, simulation: sim }));
  }
  return {
    mode: "local",
    sim,
    alerts: db.alerts.slice(0, ALERTS_LIMIT),
    subscribers: db.subscribers,
    alertConfig: db.alertConfig,
  };
}

async function persistState(mode: "mongodb" | "local", sim: SimulationDoc, newAlerts: AlertDoc[]) {
  if (mode === "mongodb") {
    const { simulation, alerts } = await getCollections();
    await simulation.updateOne({ _id: SIM_ID }, { $set: { ...sim } }, { upsert: true });
    if (newAlerts.length) {
      await alerts.insertMany(newAlerts as unknown as import("./mongodb").AlertDbDoc[]);
    }
    return;
  }

  await writeLocalDb((cur) => ({
    ...cur,
    simulation: sim,
    alerts: [...newAlerts.slice().reverse(), ...cur.alerts].slice(0, ALERTS_LIMIT),
  }));
}

async function dispatchAlertsForList(
  newAlerts: AlertDoc[],
  alertConfig: AlertConfigDoc,
  regionName: string
): Promise<AlertDoc[]> {
  if (!newAlerts.length) return newAlerts;
  return Promise.all(
    newAlerts.map(async (alert) => {
      const dispatchStatus = await dispatchAlertNotifications(alert, alertConfig, regionName);
      return { ...alert, dispatchStatus };
    })
  );
}

function countSubscribersByZone(subs: SubscriberDoc[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const s of subs) {
    counts[s.zoneId] = (counts[s.zoneId] ?? 0) + Math.max(1, s.householdSize);
  }
  return counts;
}

async function buildStateResponse(
  mode: "mongodb" | "local",
  sim: SimulationDoc,
  alerts: AlertDoc[],
  subscribersCount: number,
  alertConfig: AlertConfigDoc
): Promise<StateResponse> {
  const region = getRegion(sim.regionId);
  const weather = await fetchRegionWeather(region.id);
  const { zones: _zones, ...regionMeta } = region;
  void _zones;

  return {
    storageMode: mode,
    simulation: {
      tickCount: sim.tickCount,
      regionId: sim.regionId,
      weatherMode: sim.weatherMode,
      scenario: sim.scenario,
      lastTickAt: sim.lastTickAt,
    },
    region: regionMeta,
    weather,
    sensors: sim.sensors,
    alerts,
    subscribersCount,
    alertConfig: maskAlertConfig(alertConfig),
    summary: summarize(sim.sensors),
  };
}

export async function getCurrentState(): Promise<StateResponse> {
  const { mode, sim, alerts, subscribers, alertConfig } = await loadRawData();
  const region = getRegion(sim.regionId);
  const weather = await fetchRegionWeather(region.id);
  const ticksElapsed = Math.floor((Date.now() - new Date(sim.lastTickAt).getTime()) / TICK_MS);

  let finalSim = sim;
  let finalAlerts = alerts;

  if (ticksElapsed > 0) {
    const { simulation: advanced, newAlerts } = advanceSimulation(sim, ticksElapsed, {
      realPrecipitationMmH: weather.current.precipitationMmH,
      subscribersByZone: countSubscribersByZone(subscribers),
    });
    const dispatched = await dispatchAlertsForList(newAlerts, alertConfig, region.name);
    finalSim = advanced;
    await persistState(mode, advanced, dispatched);
    if (dispatched.length) {
      finalAlerts = [...dispatched.slice().reverse(), ...alerts].slice(0, ALERTS_LIMIT);
    }
  }

  return buildStateResponse(mode, finalSim, finalAlerts, subscribers.length, alertConfig);
}

export async function setScenario(scenario: ScenarioId, weatherMode?: WeatherMode): Promise<StateResponse> {
  const { mode, sim, alerts, subscribers, alertConfig } = await loadRawData();
  const region = getRegion(sim.regionId);
  const weather = await fetchRegionWeather(region.id);
  const ticksElapsed = Math.floor((Date.now() - new Date(sim.lastTickAt).getTime()) / TICK_MS);

  const { simulation: advanced, newAlerts } = advanceSimulation(sim, ticksElapsed, {
    targetScenario: scenario,
    weatherMode: weatherMode ?? "simulacao",
    realPrecipitationMmH: weather.current.precipitationMmH,
    subscribersByZone: countSubscribersByZone(subscribers),
  });
  const dispatched = await dispatchAlertsForList(newAlerts, alertConfig, region.name);
  await persistState(mode, advanced, dispatched);

  const finalAlerts = dispatched.length
    ? [...dispatched.slice().reverse(), ...alerts].slice(0, ALERTS_LIMIT)
    : alerts;

  return buildStateResponse(mode, advanced, finalAlerts, subscribers.length, alertConfig);
}

export async function setWeatherMode(weatherMode: WeatherMode): Promise<StateResponse> {
  const { mode, sim, alerts, subscribers, alertConfig } = await loadRawData();
  const region = getRegion(sim.regionId);
  const weather = await fetchRegionWeather(region.id);
  const updated: SimulationDoc = { ...sim, weatherMode };
  const { simulation: advanced, newAlerts } = advanceSimulation(updated, 1, {
    weatherMode,
    realPrecipitationMmH: weather.current.precipitationMmH,
    subscribersByZone: countSubscribersByZone(subscribers),
  });
  const dispatched = await dispatchAlertsForList(newAlerts, alertConfig, region.name);
  await persistState(mode, advanced, dispatched);

  const finalAlerts = dispatched.length
    ? [...dispatched.slice().reverse(), ...alerts].slice(0, ALERTS_LIMIT)
    : alerts;

  return buildStateResponse(mode, advanced, finalAlerts, subscribers.length, alertConfig);
}

export async function setRegion(regionId: RegionId): Promise<StateResponse> {
  const { mode, sim, subscribers, alertConfig } = await loadRawData();
  const fresh = createInitialSimulation(regionId, sim.weatherMode);

  if (mode === "mongodb") {
    const { simulation, alerts } = await getCollections();
    await simulation.updateOne({ _id: SIM_ID }, { $set: { ...fresh } }, { upsert: true });
    await alerts.deleteMany({});
  } else {
    await writeLocalDb((cur) => ({ ...cur, simulation: fresh, alerts: [] }));
  }

  return buildStateResponse(mode, fresh, [], subscribers.length, alertConfig);
}

export async function resetSimulation(): Promise<StateResponse> {
  const { mode, sim, subscribers, alertConfig } = await loadRawData();
  const fresh = createInitialSimulation(sim.regionId, sim.weatherMode);

  if (mode === "mongodb") {
    const { simulation, alerts } = await getCollections();
    await simulation.updateOne({ _id: SIM_ID }, { $set: { ...fresh } }, { upsert: true });
    await alerts.deleteMany({});
  } else {
    await writeLocalDb((cur) => ({ ...cur, simulation: fresh, alerts: [] }));
  }

  return buildStateResponse(mode, fresh, [], subscribers.length, alertConfig);
}

export async function ingestHardwareTelemetry(input: HardwareTelemetryInput): Promise<StateResponse> {
  const { mode, sim, alerts, subscribers, alertConfig } = await loadRawData();
  const region = getRegion(sim.regionId);
  const { simulation: updated, newAlerts } = applyHardwareTelemetry(
    sim,
    input,
    countSubscribersByZone(subscribers)
  );
  const dispatched = await dispatchAlertsForList(newAlerts, alertConfig, region.name);
  await persistState(mode, updated, dispatched);

  const finalAlerts = dispatched.length
    ? [...dispatched.slice().reverse(), ...alerts].slice(0, ALERTS_LIMIT)
    : alerts;

  return buildStateResponse(mode, updated, finalAlerts, subscribers.length, alertConfig);
}

export async function addCustomZone(zoneInput: Omit<SensorZoneDef, "id" | "x" | "y" | "slope">): Promise<StateResponse> {
  const { mode, sim, alerts, subscribers, alertConfig } = await loadRawData();
  const now = new Date().toISOString();
  const id = `z${sim.sensors.length + 1}-${Date.now().toString(36).slice(-3)}`;
  const slope = Math.max(0.2, Math.min(0.95, zoneInput.slopeDeg / 40));
  const x = Math.round(18 + ((sim.sensors.length * 23) % 66));
  const y = Math.round(20 + ((sim.sensors.length * 17) % 46));
  const zone: SensorZoneDef = { ...zoneInput, id, x, y, slope };

  const soilMoisture = 22;
  const { fs, u } = safetyFactor(zone, soilMoisture / 100);
  const riskScore = computeRiskScore(fs, 0, 0.04);
  const reading = {
    timestamp: now,
    soilMoisture,
    rainfallAccum: 2,
    tilt: 0.25,
    vibration: 0.15,
    fs,
    porePressure: u,
    intensity: 0,
    rainDurH: 0,
    thresholdRatio: 0,
    tiltRate: 0.04,
    ttfMin: null,
    riskScore,
    riskLevel: riskLevelOf(riskScore),
  };

  const newSensor: SensorState = {
    ...zone,
    battery: 98,
    online: true,
    source: "simulado",
    lastHardwareAt: null,
    rssiDbm: -55,
    firmwareVersion: "ESP32-S3-v1.4.2",
    latest: reading,
    history: [reading],
    eventConfirmed: false,
    criticalSince: null,
  };

  const updated: SimulationDoc = {
    ...sim,
    sensors: [...sim.sensors, newSensor],
  };

  await persistState(mode, updated, []);
  return buildStateResponse(mode, updated, alerts, subscribers.length, alertConfig);
}

export async function acknowledgeAlert(alertId: string, acknowledgedBy = "Operador Central"): Promise<AlertDoc[]> {
  const { mode } = await loadRawData();
  const now = new Date().toISOString();

  if (mode === "mongodb") {
    const { alerts } = await getCollections();
    await alerts.updateOne(
      { id: alertId },
      { $set: { acknowledged: true, acknowledgedAt: now, acknowledgedBy } }
    );
    const docs = await alerts.find({}).sort({ timestamp: -1 }).limit(ALERTS_LIMIT).toArray();
    return docs.map((d) => ({
      id: (d.id as string) || String(d._id),
      sensorId: d.sensorId as string,
      zoneName: d.zoneName as string,
      timestamp: d.timestamp as string,
      level: d.level as AlertDoc["level"],
      riskScore: d.riskScore as number,
      message: d.message as string,
      channels: d.channels as AlertDoc["channels"],
      recipients: d.recipients as number,
      kind: d.kind as AlertDoc["kind"],
      acknowledged: Boolean(d.acknowledged),
      acknowledgedAt: d.acknowledgedAt as string | undefined,
      acknowledgedBy: d.acknowledgedBy as string | undefined,
      dispatchStatus: d.dispatchStatus as AlertDoc["dispatchStatus"],
    }));
  }

  const db = await writeLocalDb((cur) => ({
    ...cur,
    alerts: cur.alerts.map((a) =>
      a.id === alertId ? { ...a, acknowledged: true, acknowledgedAt: now, acknowledgedBy } : a
    ),
  }));
  return db.alerts;
}

export async function listSubscribers(): Promise<SubscriberDoc[]> {
  const { subscribers } = await loadRawData();
  return subscribers;
}

export async function addSubscriber(
  input: Omit<SubscriberDoc, "id" | "createdAt" | "zoneName">
): Promise<SubscriberDoc[]> {
  const { mode, sim } = await loadRawData();
  const zone = sim.sensors.find((s) => s.id === input.zoneId);
  const doc: SubscriberDoc = {
    ...input,
    id: randomUUID(),
    zoneName: zone?.name ?? input.zoneId,
    createdAt: new Date().toISOString(),
  };

  if (mode === "mongodb") {
    const { subscribers } = await getCollections();
    await subscribers.insertOne(doc as unknown as import("./mongodb").SubscriberDbDoc);
    return listSubscribers();
  }

  const db = await writeLocalDb((cur) => ({
    ...cur,
    subscribers: [doc, ...cur.subscribers],
  }));
  return db.subscribers;
}

export async function removeSubscriber(id: string): Promise<SubscriberDoc[]> {
  const { mode } = await loadRawData();
  if (mode === "mongodb") {
    const { subscribers } = await getCollections();
    await subscribers.deleteOne({ id });
    return listSubscribers();
  }
  const db = await writeLocalDb((cur) => ({
    ...cur,
    subscribers: cur.subscribers.filter((s) => s.id !== id),
  }));
  return db.subscribers;
}

export async function updateAlertConfig(patch: Partial<AlertConfigDoc>): Promise<AlertConfigDoc> {
  const { mode, alertConfig } = await loadRawData();
  const merged: AlertConfigDoc = {
    ...alertConfig,
    ...patch,
    telegramBotToken:
      patch.telegramBotToken === undefined ? alertConfig.telegramBotToken : patch.telegramBotToken,
    telegramChatId:
      patch.telegramChatId === undefined ? alertConfig.telegramChatId : patch.telegramChatId,
    webhookUrl: patch.webhookUrl === undefined ? alertConfig.webhookUrl : patch.webhookUrl,
  };

  if (mode === "mongodb") {
    const { config } = await getCollections();
    await config.updateOne({ _id: CFG_ID }, { $set: { ...merged } }, { upsert: true });
    return merged;
  }

  await writeLocalDb((cur) => ({ ...cur, alertConfig: merged }));
  return merged;
}

export async function triggerTestAlert(sensorId?: string): Promise<AlertDoc> {
  const { mode, sim, subscribers, alertConfig } = await loadRawData();
  const region = getRegion(sim.regionId);
  const sensor = sim.sensors.find((s) => s.id === sensorId) ?? sim.sensors[0];
  const now = new Date().toISOString();
  const subsCount = countSubscribersByZone(subscribers)[sensor.id] ?? 0;

  const baseAlert: AlertDoc = {
    id: randomUUID(),
    sensorId: sensor.id,
    zoneName: sensor.name,
    timestamp: now,
    level: "alto",
    riskScore: Math.max(65, sensor.latest.riskScore),
    kind: "alerta",
    message: `[TESTE DE DISPARO] Verificação do sistema de aviso em ${sensor.name}. Ponto de apoio: ${sensor.evacuationPoint}.`,
    channels: ["whatsapp", "telegram", "sms"],
    recipients: subsCount + sensor.households,
    acknowledged: false,
  };

  const dispatchStatus = await dispatchAlertNotifications(baseAlert, alertConfig, region.name, true);
  const finalAlert: AlertDoc = { ...baseAlert, dispatchStatus };

  if (mode === "mongodb") {
    const { alerts } = await getCollections();
    await alerts.insertOne(finalAlert as unknown as import("./mongodb").AlertDbDoc);
  } else {
    await writeLocalDb((cur) => ({
      ...cur,
      alerts: [finalAlert, ...cur.alerts].slice(0, ALERTS_LIMIT),
    }));
  }

  return finalAlert;
}
