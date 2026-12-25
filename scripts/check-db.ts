import { sql } from "drizzle-orm";
import { createDatabase, directDatabaseUrl } from "./_db";

async function main(): Promise<void> {
  const pooledUrl = process.env.DATABASE_URL;
  if (!pooledUrl) throw new Error("DATABASE_URL is required.");
  const directUrl = directDatabaseUrl();
  const pooledHost = new URL(pooledUrl).hostname;
  const directHost = new URL(directUrl).hostname;
  const pooled = createDatabase(pooledUrl);
  const direct = createDatabase(directUrl);

  try {
    await pooled.db.execute(sql`select now()`);
    await direct.db.execute(sql`select now()`);
    const tableRows = await direct.db.execute<{ count: number }>(
      sql`select count(*)::int as count from information_schema.tables where table_schema = 'public'`,
    );
    const tableCount = tableRows.rows[0]?.count;
    if (tableCount === undefined) throw new Error("Could not read the public table count.");

    console.log(`Pooled host: ${pooledHost}`);
    console.log(`Direct host: ${directHost}`);
    console.log(`Pooled host contains -pooler: ${pooledHost.includes("-pooler")}`);
    console.log(
      `Both hosts contain ap-southeast-1: ${
        pooledHost.includes("ap-southeast-1") && directHost.includes("ap-southeast-1")
      }`,
    );
    console.log(`Public schema table count: ${tableCount}`);
    if (!pooledHost.includes("ap-southeast-1") || !directHost.includes("ap-southeast-1")) {
      console.warn("WARNING: one or both database hosts are not in the expected ap-southeast-1 region.");
    }
  } finally {
    await Promise.all([pooled.pool.end(), direct.pool.end()]);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Database check failed.");
  process.exitCode = 1;
});
