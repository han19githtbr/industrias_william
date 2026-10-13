import { getCollections } from "./mongodb";
import { createInitialSimulation, advanceSimulation, summarize } from "./simulation";
import { SimulationDoc, AlertDoc, StateResponse, ScenarioId } from "./types";

const SIM_ID = "sim-1";
const TICK_MS = 3000;
const ALERTS_LIMIT = 30;

export async function loadRawSimulation(): Promise<SimulationDoc> {
  const { simulation } = await getCollections();
  const doc = await simulation.findOne({ _id: SIM_ID });
  if (doc) {
    const { _id, ...rest } = doc;
    void _id;
    const sim = rest as unknown as SimulationDoc;
    // estado salvo por versão anterior (sem campos físicos): recria
    if (sim.sensors?.[0]?.latest?.fs !== undefined) return sim;
  }

  const fresh = createInitialSimulation();
  await simulation.replaceOne({ _id: SIM_ID }, { _id: SIM_ID, ...fresh }, { upsert: true });
  return fresh;
}

async function persist(sim: SimulationDoc, newAlerts: AlertDoc[]) {
  const { simulation, alerts } = await getCollections();
  await simulation.updateOne({ _id: SIM_ID }, { $set: { ...sim } }, { upsert: true });
  if (newAlerts.length) {
    await alerts.insertMany(newAlerts as unknown as import("./mongodb").AlertDbDoc[]);
  }
}

export async function getRecentAlerts(): Promise<AlertDoc[]> {
  const { alerts } = await getCollections();
  const docs = await alerts.find({}).sort({ timestamp: -1 }).limit(ALERTS_LIMIT).toArray();
  return docs.map((d) => ({
    sensorId: d.sensorId,
    zoneName: d.zoneName,
    timestamp: d.timestamp,
    level: d.level,
    riskScore: d.riskScore,
    message: d.message,
    channels: d.channels,
    recipients: d.recipients,
    kind: d.kind,
  })) as AlertDoc[];
}

export async function getCurrentState(): Promise<StateResponse> {
  const sim = await loadRawSimulation();
  const ticksElapsed = Math.floor((Date.now() - new Date(sim.lastTickAt).getTime()) / TICK_MS);

  let finalSim = sim;
  if (ticksElapsed > 0) {
    const { simulation: advanced, newAlerts } = advanceSimulation(sim, ticksElapsed);
    finalSim = advanced;
    await persist(advanced, newAlerts);
  }

  const alerts = await getRecentAlerts();

  return {
    simulation: {
      tickCount: finalSim.tickCount,
      scenario: finalSim.scenario,
      lastTickAt: finalSim.lastTickAt,
    },
    sensors: finalSim.sensors,
    alerts,
    summary: summarize(finalSim.sensors),
  };
}

export async function setScenario(scenario: ScenarioId): Promise<StateResponse> {
  const sim = await loadRawSimulation();
  const ticksElapsed = Math.floor((Date.now() - new Date(sim.lastTickAt).getTime()) / TICK_MS);
  const { simulation: advanced, newAlerts } = advanceSimulation(sim, ticksElapsed);
  const updated: SimulationDoc = { ...advanced, scenario };
  await persist(updated, newAlerts);

  const alerts = await getRecentAlerts();
  return {
    simulation: { tickCount: updated.tickCount, scenario: updated.scenario, lastTickAt: updated.lastTickAt },
    sensors: updated.sensors,
    alerts,
    summary: summarize(updated.sensors),
  };
}

export async function resetSimulation(): Promise<StateResponse> {
  const { simulation, alerts } = await getCollections();
  const fresh = createInitialSimulation();
  await simulation.updateOne({ _id: SIM_ID }, { $set: { ...fresh } }, { upsert: true });
  await alerts.deleteMany({});

  return {
    simulation: { tickCount: fresh.tickCount, scenario: fresh.scenario, lastTickAt: fresh.lastTickAt },
    sensors: fresh.sensors,
    alerts: [],
    summary: summarize(fresh.sensors),
  };
}
