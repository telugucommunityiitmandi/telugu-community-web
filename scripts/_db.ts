import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "../src/db/schema";

export function directDatabaseUrl(): string {
  const url = process.env.DATABASE_URL_DIRECT;
  if (!url) throw new Error("DATABASE_URL_DIRECT is required.");
  return url;
}

export function createDatabase(connectionString: string) {
  const pool = new Pool({ connectionString, max: 1 });
  return { db: drizzle(pool, { schema }), pool };
}

export function assertDevDatabase(): string {
  if (process.env.NODE_ENV === "production") {
    throw new Error("This script is disabled when NODE_ENV is production.");
  }
  const url = directDatabaseUrl();
  const expectedHost = process.env.DEV_DB_HOST;
  if (!expectedHost) throw new Error("DEV_DB_HOST is required for this script.");
  const host = new URL(url).hostname;
  if (host !== expectedHost) {
    throw new Error("Refusing to modify a database that is not the allowlisted DEV_DB_HOST.");
  }
  return url;
}
