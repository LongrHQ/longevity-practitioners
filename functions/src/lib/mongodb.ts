import { MongoClient, Db } from "mongodb";

/**
 * MongoDB singleton for Firebase Cloud Functions.
 *
 * Uses a module-level cached client so every function invocation within the same
 * cold-start shares one connection pool.  The target database defaults to
 * `longevity_direct` (overridable via MONGODB_DB env var).
 */

const MONGODB_URI = process.env.MONGODB_URI as string;
const MONGODB_DB = process.env.MONGODB_DB || "longevity_direct";

let cachedClient: MongoClient | null = null;

export async function getClient(): Promise<MongoClient> {
  if (cachedClient) return cachedClient;

  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }

  cachedClient = new MongoClient(MONGODB_URI);
  await cachedClient.connect();
  console.log("✅ MongoDB connected");
  return cachedClient;
}

export async function getDb(): Promise<Db> {
  const client = await getClient();
  return client.db(MONGODB_DB);
}
