import "server-only";

import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  TURNSTILE_SECRET_KEY: z.string().optional(),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

let validatedEnv: AppEnv | undefined;

export function getEnv(): AppEnv {
  if (validatedEnv) return validatedEnv;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const variables = parsed.error.issues
      .map((issue) => issue.path.join("."))
      .filter((name, index, names) => names.indexOf(name) === index);
    throw new Error(`Invalid server environment. Check: ${variables.join(", ")}`);
  }

  validatedEnv = parsed.data;
  return validatedEnv;
}
