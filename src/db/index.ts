import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

type DrizzleDb = ReturnType<typeof createDb>;

function createDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  const client = postgres(process.env.DATABASE_URL, { max: 10 });
  return drizzle(client, { schema });
}

// Created lazily on first query: `next build` imports route modules without
// a database available, and in development the instance is cached on
// globalThis so HMR reloads don't exhaust the connection pool.
const globalForDb = globalThis as unknown as { db?: DrizzleDb };

function getDb(): DrizzleDb {
  if (!globalForDb.db) {
    globalForDb.db = createDb();
  }
  return globalForDb.db;
}

export const db: DrizzleDb = new Proxy({} as DrizzleDb, {
  get(_target, prop, receiver) {
    const value = Reflect.get(getDb(), prop, receiver);
    return typeof value === "function" ? value.bind(getDb()) : value;
  },
});

export type Database = DrizzleDb;
