import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { AlertConfigDoc, AlertDoc, SimulationDoc, SubscriberDoc } from "./types";

export interface LocalDbSchema {
  simulation: SimulationDoc | null;
  alerts: AlertDoc[];
  subscribers: SubscriberDoc[];
  alertConfig: AlertConfigDoc;
}

const DB_FILENAME = "industrias-william-db.json";

function getCandidateDirs(): string[] {
  const dirs: string[] = [];
  if (process.env.LOCAL_DB_DIR) {
    dirs.push(process.env.LOCAL_DB_DIR);
  }

  const isReadOnlyServerless =
    Boolean(process.env.VERCEL) ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
    process.cwd().startsWith("/var/task");

  const cwdDataDir = path.join(process.cwd(), ".data");
  const tmpDataDir = path.join(os.tmpdir(), "industrias-william-data");

  if (isReadOnlyServerless) {
    dirs.push(tmpDataDir);
  } else {
    dirs.push(cwdDataDir, tmpDataDir);
  }

  return Array.from(new Set(dirs));
}

function createDefaultDb(): LocalDbSchema {
  const now = new Date().toISOString();
  return {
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
        createdAt: now,
      },
      {
        id: "sub-demo-2",
        name: "Núcleo Comunitário Defesa Civil",
        zoneId: "z2",
        zoneName: "Beco do Cascalho",
        channel: "telegram",
        contact: "@nucleo_encosta_rj",
        householdSize: 3,
        createdAt: now,
      },
    ],
    alertConfig: {
      enableRealDispatch: false,
      minLevelForDispatch: "alto",
    },
  };
}

let activeDir: string | null = null;
let memoryDb: LocalDbSchema | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function normalizeParsedDb(parsed: Partial<LocalDbSchema>): LocalDbSchema {
  const defaults = createDefaultDb();
  return {
    simulation: parsed.simulation ?? null,
    alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
    subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : defaults.subscribers,
    alertConfig: parsed.alertConfig ?? defaults.alertConfig,
  };
}

export async function readLocalDb(): Promise<LocalDbSchema> {
  const dirs = activeDir
    ? [activeDir, ...getCandidateDirs().filter((d) => d !== activeDir)]
    : getCandidateDirs();

  for (const dir of dirs) {
    try {
      const raw = await fs.readFile(path.join(dir, DB_FILENAME), "utf-8");
      const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
      activeDir = dir;
      const normalized = normalizeParsedDb(parsed);
      memoryDb = structuredClone(normalized);
      return normalized;
    } catch {
      // File may not exist in this directory yet; check next candidate.
    }
  }

  return memoryDb ? structuredClone(memoryDb) : createDefaultDb();
}

export async function writeLocalDb(updater: (db: LocalDbSchema) => LocalDbSchema): Promise<LocalDbSchema> {
  let result!: LocalDbSchema;
  const next = writeQueue.then(async () => {
    const current = await readLocalDb();
    result = updater(current);
    memoryDb = structuredClone(result);

    const dirs = activeDir
      ? [activeDir, ...getCandidateDirs().filter((d) => d !== activeDir)]
      : getCandidateDirs();

    for (const dir of dirs) {
      try {
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(dir, DB_FILENAME), JSON.stringify(result, null, 2), "utf-8");
        activeDir = dir;
        return;
      } catch {
        // Fall back to the next writable directory (e.g. os.tmpdir() on read-only serverless FS).
      }
    }
  });
  writeQueue = next.catch(() => {});
  await next;
  return result;
}
