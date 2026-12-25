import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

try {
  process.loadEnvFile(".env.local");
} catch {
  /* CI/Vercel provide env directly */
}

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const secrets = ["BETTER_AUTH_SECRET", "GOOGLE_CLIENT_SECRET", "TURNSTILE_SECRET_KEY", "DATABASE_URL", "DATABASE_URL_DIRECT"]
  .map((name) => [name, process.env[name] ?? ""] as const)
  .filter(([, v]) => v.length >= 16 && !v.startsWith("1x000000"));

const serverFiles = walk(".next/server/app").filter((f) => /\.(html|rsc|body)$/.test(f));
const staticFiles = walk(".next/static").filter((f) => /\.(js|css|json)$/.test(f));
if (serverFiles.length === 0 || staticFiles.length === 0) {
  console.error("check:leaks: run `npm run build` first.");
  process.exit(1);
}

const serverRule = /payee(Name|UpiId)\\?"?\s*:|updatedById|updated_by_id|updatedBy\\?"\s*:|demo\.collector/i;
const staticRule = /demo\.collector|demo\.[a-z0-9_.-]+@students\.iitmandi|tcw-demo-v/i;
let failures = 0;
for (const [files, rule] of [[serverFiles, serverRule], [staticFiles, staticRule]] as const) {
  for (const file of files) {
    const content = readFileSync(file, "utf8");
    const match = content.match(rule)?.[0];
    const secret = secrets.find(([, v]) => content.includes(v))?.[0];
    if (match || secret) {
      failures += 1;
      console.error(`LEAK ${file}: ${match ?? `value of ${secret}`}`);
    }
  }
}
if (failures > 0) process.exit(1);
console.log(`check:leaks PASS (${serverFiles.length} prerendered, ${staticFiles.length} static files)`);
