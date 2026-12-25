import { assertDevDatabase, createDatabase } from "./_db";

async function main(): Promise<void> {
  const url = assertDevDatabase();
  const { pool } = createDatabase(url);
  try {
    await pool.query("DROP SCHEMA public CASCADE");
    await pool.query("CREATE SCHEMA public");
    await pool.query("DROP SCHEMA IF EXISTS drizzle CASCADE");
  } finally {
    await pool.end();
  }
  console.log("DEV schemas reset. Re-run `npm run db:migrate`, then seed the database.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "DEV database reset failed.");
  process.exitCode = 1;
});
