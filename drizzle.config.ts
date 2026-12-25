import { defineConfig } from "drizzle-kit";

try {
  process.loadEnvFile(".env.local");
} catch (error) {
  if (error instanceof Error && "code" in error && error.code !== "ENOENT") {
    throw error;
  }
}

const directUrl = process.env.DATABASE_URL_DIRECT;
if (!directUrl) {
  throw new Error("DATABASE_URL_DIRECT is required for Drizzle migrations.");
}

export default defineConfig({
  schema: ["./src/db/schema.ts", "./src/db/auth-schema.ts"],
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: directUrl },
});
