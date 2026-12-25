import "server-only";
import type { AuditEntity } from "@/lib/types";
import type { AuditInput } from "@/server/audit";

function show(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString();
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}

/** One audit row per column that actually changed. */
export function diffEntries(
  base: { entity: AuditEntity; entityId: string; entityLabel: string },
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): AuditInput[] {
  return Object.keys(after)
    .filter((key) => show(before[key]) !== show(after[key]))
    .map((key) => ({ ...base, action: "update" as const, field: key, oldValue: show(before[key]), newValue: show(after[key]) }));
}
