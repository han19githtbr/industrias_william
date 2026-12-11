import { promises as fs } from "fs";
import path from "path";
import { AlertConfigDoc, AlertDoc, SimulationDoc, SubscriberDoc } from "./types";

export interface LocalDbSchema {
  simulation: SimulationDoc | null;
  alerts: AlertDoc[];
  subscribers: SubscriberDoc[];
  alertConfig: AlertConfigDoc;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "industrias-william-db.json");

const DEFAULT_DB: LocalDbSchema = {
  simulation: null,
  alerts: [],
  subscribers: [
    {
      id: "sub-demo-1",
      name: "Associação de Moradores Vila Alta",
      zoneId: "z1",
      zoneName: "Vila Alta (Cota 280m)",
      channel: "whatsapp",
      contact: "+55 (21) 99999-0101",
      householdSize: 4,
      createdAt: new Date().toISOString(),
    },
    {
      id: "sub-demo-2",
      name: "Núcleo Comunitário Defesa Civil",
      zoneId: "z2",
      zoneName: "Beco do Cascalho",
      channel: "telegram",
      contact: "@nucleo_encosta_rj",
      householdSize: 3,
      createdAt: new Date().toISOString(),
    },
  ],
  alertConfig: {
    enableRealDispatch: false,
    minLevelForDispatch: "alto",
  },
};

let writeQueue: Promise<void> = Promise.resolve();

export async function readLocalDb(): Promise<LocalDbSchema> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
    return {
      simulation: parsed.simulation ?? null,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : DEFAULT_DB.subscribers,
      alertConfig: parsed.alertConfig ?? DEFAULT_DB.alertConfig,
    };
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

export async function writeLocalDb(updater: (db: LocalDbSchema) => LocalDbSchema): Promise<LocalDbSchema> {
  let result!: LocalDbSchema;
  writeQueue = writeQueue.then(async () => {
    const current = await readLocalDb();
    result = updater(current);
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_FILE, JSON.stringify(result, null, 2), "utf-8");
  });
  await writeQueue;
  return result;
}
