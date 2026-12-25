import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { drizzle } from "drizzle-orm/neon-http";

// CLI only; keep plugins in sync with src/lib/auth/auth.ts
const database = drizzle.mock();

export default betterAuth({
  database: drizzleAdapter(database, { provider: "pg" }),
  emailAndPassword: { enabled: false },
  socialProviders: {
    google: {
      clientId: "cli-only-client-id",
      clientSecret: "cli-only-client-secret",
    },
  },
});
