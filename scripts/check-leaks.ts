import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const outputDirectory = join(process.cwd(), ".next", "server", "app");
const leakPattern = /(payee|updatedById|updated_by_id|"updatedBy"\s*:|demo\.collector)/i;

function findLeaks(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filePath = join(directory, entry.name);
    if (entry.isDirectory()) return findLeaks(filePath);
    if (!entry.isFile()) return [];
    return leakPattern.test(readFileSync(filePath, "utf8"))
      ? [relative(process.cwd(), filePath)]
      : [];
  });
}

if (!existsSync(outputDirectory)) {
  console.error("Build output is missing; run npm run build first.");
  process.exitCode = 1;
} else {
  const offendingFiles = findLeaks(outputDirectory);
  if (offendingFiles.length > 0) {
    console.error("Potential public-data leaks found:");
    for (const file of offendingFiles) console.error(file);
    process.exitCode = 1;
  } else {
    console.info("No public-data leaks found in .next/server/app.");
  }
}
