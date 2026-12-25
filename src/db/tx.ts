import "server-only";

import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { getEnv } from "@/env";
import * as schema from "./schema";

type Transaction = Parameters<
  Parameters<ReturnType<typeof drizzle<typeof schema>>["transaction"]>[0]
>[0];

export async function withTx<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
  const connectionString = getEnv().DATABASE_URL;
  const host = new URL(connectionString).host;
  if (!host.includes("-pooler")) {
    throw new Error("DATABASE_URL must use Neon’s pooled connection host.");
  }

  const pool = new Pool({ connectionString, max: 1 });
  try {
    const database = drizzle(pool, { schema });
    return await database.transaction((tx) => fn(tx), {
      isolationLevel: "read committed",
    });
  } finally {
    await pool.end();
  }
}
