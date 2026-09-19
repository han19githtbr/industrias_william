import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "industrias_william";

if (!uri) {
  // Não lançamos no import (isso quebraria o build). O erro aparece
  // apenas quando uma rota de API tentar de fato usar o banco.
  console.warn(
    "[mongodb] MONGODB_URI não definida. Configure o arquivo .env.local (veja README.md)."
  );
}

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function createClientPromise(): Promise<MongoClient> {
  if (!uri) {
    return Promise.reject(
      new Error(
        "MONGODB_URI não configurada. Copie .env.example para .env.local e informe a connection string do MongoDB Atlas."
      )
    );
  }
  const client = new MongoClient(uri, {
    maxPoolSize: 5,
  });
  return client.connect();
}

// Em desenvolvimento reutilizamos a mesma conexão entre hot-reloads.
// Em produção (Vercel), cada instância de função mantém sua própria promise
// dentro do escopo do módulo, reaproveitada entre invocações "quentes".
let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === "development") {
  if (!global._mongoClientPromise) {
    global._mongoClientPromise = createClientPromise();
  }
  clientPromise = global._mongoClientPromise;
} else {
  clientPromise = createClientPromise();
}

export async function getDb() {
  const client = await clientPromise;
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

export async function getCollections() {
  const db = await getDb();
  return {
    simulation: db.collection<SimulationDbDoc>("simulation_state"),
    alerts: db.collection<AlertDbDoc>("alerts"),
  };
}
