import { Pool as NeonPool } from "@neondatabase/serverless";
import { Pool as PgPool } from "pg";
import { sql } from "drizzle-orm";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";

const ATTEMPT_TIMEOUT_MS = 15_000;

function elapsedMs(start: number): number {
  return Math.round(performance.now() - start);
}

async function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ATTEMPT_TIMEOUT_MS} ms`));
    }, ATTEMPT_TIMEOUT_MS);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

async function checkNeon(connectionString: string): Promise<number> {
  const pool = new NeonPool({ connectionString, max: 1 });
  const start = performance.now();
  let stepStart = start;
  let stepElapsed = 0;

  try {
    const db = drizzleNeon(pool);
    await withTimeout(
      db.transaction(async (tx) => {
        await tx.execute(sql`select now()`);
        stepElapsed = elapsedMs(stepStart);
        console.log(`  neon-serverless select now(): ${stepElapsed} ms`);

        stepStart = performance.now();
        await tx.execute(sql`select id from events limit 1 for update`);
        stepElapsed = elapsedMs(stepStart);
        console.log(`  neon-serverless lock event: ${stepElapsed} ms`);
      }),
      "neon-serverless transaction",
    );
    return elapsedMs(start);
  } finally {
    await pool.end();
  }
}

async function checkPg(connectionString: string): Promise<number> {
  const pool = new PgPool({ connectionString, max: 1 });
  const start = performance.now();
  let stepStart = start;
  let stepElapsed = 0;

  try {
    const db = drizzlePg(pool);
    await withTimeout(
      db.transaction(async (tx) => {
        await tx.execute(sql`select now()`);
        stepElapsed = elapsedMs(stepStart);
        console.log(`  pg select now(): ${stepElapsed} ms`);

        stepStart = performance.now();
        await tx.execute(sql`select id from events limit 1 for update`);
        stepElapsed = elapsedMs(stepStart);
        console.log(`  pg lock event: ${stepElapsed} ms`);
      }),
      "pg transaction",
    );
    return elapsedMs(start);
  } finally {
    await pool.end();
  }
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required.");

  const host = new URL(connectionString).host;
  if (!host.includes("-pooler")) {
    throw new Error("DATABASE_URL must use the pooled connection host.");
  }

  let attemptStart = performance.now();
  try {
    attemptStart = performance.now();
    const elapsed = await checkNeon(connectionString);
    console.log(`PASS neon-serverless: ${elapsed} ms`);
  } catch (error: unknown) {
    const elapsed = elapsedMs(attemptStart);
    console.log(`FAIL neon-serverless: ${elapsed} ms`);
    console.error(error instanceof Error ? error.message : "neon-serverless transaction failed.");
  }

  attemptStart = performance.now();
  try {
    attemptStart = performance.now();
    const elapsed = await checkPg(connectionString);
    console.log(`PASS pg: ${elapsed} ms`);
  } catch (error: unknown) {
    const elapsed = elapsedMs(attemptStart);
    console.log(`FAIL pg: ${elapsed} ms`);
    console.error(error instanceof Error ? error.message : "pg transaction failed.");
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Transaction check failed.");
  process.exitCode = 1;
});
