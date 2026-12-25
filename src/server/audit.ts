import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditHead, auditLog } from "@/db/schema";
import type { ActorRef, AuditAction, AuditEntity } from "@/lib/types";
import { sha256Hex, type Tx } from "@/server/event-sql";

export interface AuditInput {
  entity: AuditEntity;
  entityId: string;
  entityLabel?: string | null;
  action: AuditAction;
  field?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
}

type HashedFields = Omit<typeof auditLog.$inferInsert, "id" | "rowHash" | "prevHash">;

function clip(v: string | null | undefined): string | null {
  if (v === null || v === undefined) return null;
  return Array.from(v).slice(0, 200).join("");
}

/** Field order is part of the chain: never reorder. */
function hashRow(prevHash: string, r: HashedFields): string {
  return sha256Hex(
    prevHash +
      JSON.stringify([
        r.at?.toISOString(), r.actorId, r.actorName, r.actorRole, r.entity, r.entityId,
        r.entityLabel ?? null, r.action, r.field ?? null, r.oldValue ?? null, r.newValue ?? null,
      ]),
  );
}

/** Call in the SAME transaction as the change, after all other locks (audit_head is always locked last). */
export async function writeAudit(tx: Tx, actor: ActorRef, entries: AuditInput[]): Promise<void> {
  if (entries.length === 0) return;
  const head = await tx.select({ lastHash: auditHead.lastHash }).from(auditHead).where(eq(auditHead.id, 1)).for("update");
  let prev = head[0]?.lastHash;
  if (!prev) throw new Error("audit_head is not seeded");
  let lastId = 0;
  for (const e of entries) {
    const fields: HashedFields = {
      at: new Date(),
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      entity: e.entity,
      entityId: e.entityId,
      entityLabel: clip(e.entityLabel),
      action: e.action,
      field: e.field ?? null,
      oldValue: clip(e.oldValue),
      newValue: clip(e.newValue),
    };
    const rowHash = hashRow(prev, fields);
    const inserted = await tx.insert(auditLog).values({ ...fields, prevHash: prev, rowHash }).returning({ id: auditLog.id });
    lastId = inserted[0]?.id ?? lastId;
    prev = rowHash;
  }
  await tx.update(auditHead).set({ lastHash: prev, lastEntryId: lastId }).where(eq(auditHead.id, 1));
}

export async function verifyAuditChain(): Promise<{ checked: number; brokenAtId: number | null }> {
  const rows = await db.select().from(auditLog).orderBy(asc(auditLog.id));
  let prev = "0".repeat(64);
  for (const r of rows) {
    if (r.prevHash !== prev || hashRow(prev, r) !== r.rowHash) return { checked: rows.length, brokenAtId: r.id };
    prev = r.rowHash;
  }
  const head = await db.select({ lastHash: auditHead.lastHash }).from(auditHead).where(eq(auditHead.id, 1));
  if (head[0]?.lastHash !== prev) return { checked: rows.length, brokenAtId: rows.at(-1)?.id ?? 0 };
  return { checked: rows.length, brokenAtId: null };
}
