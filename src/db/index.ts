import "server-only";

import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import { getEnv } from "@/env";

const connectionString = getEnv().DATABASE_URL;
const pooledHost = new URL(connectionString).host;
if (!pooledHost.includes("-pooler")) {
  throw new Error("DATABASE_URL must use Neon’s pooled connection host.");
}

// [DEV-ONLY] remove in Prompt 5a
const logger =
  process.env.DB_QUERY_LOG === "1" && !process.env.VERCEL
    ? {
        logQuery(query: string) {
          console.info(`[db] ${query}`);
        },
      }
    : false;

export const db = drizzle(connectionString, { schema, logger });
