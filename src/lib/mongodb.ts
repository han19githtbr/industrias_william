import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "industrias_william";

export function isMongoConfigured(): boolean {
  return Boolean(uri && uri.trim().length > 0);
}

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function createClientPromise(): Promise<MongoClient> {
  if (!uri) {
    return Promise.reject(new Error("MONGODB_URI não configurada."));
  }
  const client = new MongoClient(uri, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 4000,
  });
  return client.connect();
}

let clientPromise: Promise<MongoClient> | null = null;

function getClientPromise(): Promise<MongoClient> {
  if (process.env.NODE_ENV === "development") {
    if (!global._mongoClientPromise) {
      global._mongoClientPromise = createClientPromise();
    }
    return global._mongoClientPromise;
  }
  if (!clientPromise) {
    clientPromise = createClientPromise();
  }
  return clientPromise;
}

export async function getDb() {
  const client = await getClientPromise();
  return client.db(dbName);
}

export interface SimulationDbDoc {
  _id: string;
  [key: string]: unknown;
}

export interface AlertDbDoc {
  _id?: string;
  [key: string]: unknown;
}

export interface SubscriberDbDoc {
  _id?: string;
  [key: string]: unknown;
}

export interface ConfigDbDoc {
  _id: string;
  [key: string]: unknown;
}

export async function getCollections() {
  const db = await getDb();
  return {
    simulation: db.collection<SimulationDbDoc>("simulation_state"),
    alerts: db.collection<AlertDbDoc>("alerts"),
    subscribers: db.collection<SubscriberDbDoc>("subscribers"),
    config: db.collection<ConfigDbDoc>("app_config"),
  };
}
