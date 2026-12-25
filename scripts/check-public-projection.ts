import { demoSeed } from "../src/lib/mock-data";
import { toPublicEvent as toDatabasePublicEvent, toPublicFestival as toDatabasePublicFestival } from "../src/db/mappers";
import { events, festivals } from "../src/db/schema";
import { toPublicEvent, toPublicFestival } from "../src/lib/public";
import { assertDevDatabase, createDatabase } from "./_db";

const forbiddenProjectionData = /payee|updatedById|updated_by_id|updatedByRole|"updatedBy"\s*:/i;

function assertSafeProjection(
  label: string,
  value: object,
  payment: { amountInr: number } | null | undefined,
): void {
  const json = JSON.stringify(value);
  if (forbiddenProjectionData.test(json)) {
    throw new Error(`${label} contains a forbidden public projection field.`);
  }
  if (payment !== undefined && payment !== null) {
    const keys = Object.keys(payment);
    if (keys.length !== 1 || keys[0] !== "amountInr") {
      throw new Error(`${label} payment projection must contain exactly amountInr.`);
    }
  }
}

async function main(): Promise<void> {
  const url = assertDevDatabase();
  const { db, pool } = createDatabase(url);
  try {
    const databaseEvents = await db.select().from(events);
    const databaseFestivals = await db.select().from(festivals);

    for (const row of databaseEvents) {
      const projection = toDatabasePublicEvent(row);
      assertSafeProjection(`database event ${row.id}`, projection, projection.payment);
    }
    for (const row of databaseFestivals) {
      const projection = toDatabasePublicFestival(row);
      assertSafeProjection(`database festival ${row.id}`, projection, undefined);
    }

    for (const event of demoSeed.events) {
      const projection = toPublicEvent(event);
      assertSafeProjection(`mock event ${event.id}`, projection, projection.payment);
    }
    for (const festival of demoSeed.festivals) {
      const projection = toPublicFestival(festival);
      assertSafeProjection(`mock festival ${festival.id}`, projection, undefined);
    }
  } finally {
    await pool.end();
  }
  console.log("Public event and festival projections contain no private payment or actor fields.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Public projection check failed.");
  process.exitCode = 1;
});
