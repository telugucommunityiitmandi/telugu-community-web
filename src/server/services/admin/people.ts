import "server-only";
import { and, eq } from "drizzle-orm";
import { alumniProfiles, committeeMembers } from "@/db/schema";
import { withTx } from "@/db/tx";
import type { ActionResult, ActorRef } from "@/lib/types";
import { writeAudit } from "@/server/audit";
import { fail, ok, type Tx } from "@/server/event-sql";

export async function reviewAlumni(actor: ActorRef, profileId: string, decision: "approved" | "rejected"): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const rows = await tx.update(alumniProfiles)
      .set({ status: decision, reviewedAt: new Date(), reviewedById: actor.id })
      .where(eq(alumniProfiles.id, profileId))
      .returning({ name: alumniProfiles.name });
    if (!rows[0]) return fail("not_found", "Profile not found.");
    await writeAudit(tx, actor, [{ entity: "alumni", entityId: profileId, entityLabel: rows[0].name, action: "update", field: "status", newValue: decision }]);
    return ok({ id: profileId });
  });
}

/** Locks every active admin row so two concurrent removals can never leave fewer than two. */
async function wouldDropBelowTwo(tx: Tx, removingId: string): Promise<boolean> {
  const admins = await tx.select({ id: committeeMembers.id }).from(committeeMembers)
    .where(and(eq(committeeMembers.role, "admin"), eq(committeeMembers.active, true)))
    .for("update");
  return admins.some((a) => a.id === removingId) && admins.length - 1 < 2;
}

const TOO_FEW = "At least 2 active core admins are required.";

export async function addCommitteeMember(
  actor: ActorRef,
  input: { name: string; email: string; role: "admin" | "advisor" },
): Promise<ActionResult<{ id: string }>> {
  const emailKey = input.email.toLowerCase();
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const existing = (await tx.select().from(committeeMembers).where(eq(committeeMembers.emailKey, emailKey)).for("update"))[0];
    if (existing?.active) return fail("duplicate", "That email is already on the committee.");
    const values = { name: input.name, email: input.email, emailKey, role: input.role, active: true, addedAt: new Date(), addedById: actor.id, addedByName: actor.name };
    const rows = existing
      ? await tx.update(committeeMembers).set(values).where(eq(committeeMembers.id, existing.id)).returning({ id: committeeMembers.id })
      : await tx.insert(committeeMembers).values(values).returning({ id: committeeMembers.id });
    const row = rows[0];
    if (!row) throw new Error("committee write failed");
    await writeAudit(tx, actor, [{ entity: "committee", entityId: row.id, entityLabel: input.email, action: "create", field: "role", newValue: input.role }]);
    return ok({ id: row.id });
  });
}

export async function setCommitteeActive(actor: ActorRef, memberId: string, active: boolean): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    if (!active && (await wouldDropBelowTwo(tx, memberId))) return fail("validation", TOO_FEW);
    const rows = await tx.update(committeeMembers).set({ active }).where(eq(committeeMembers.id, memberId)).returning({ email: committeeMembers.email });
    if (!rows[0]) return fail("not_found", "Member not found.");
    await writeAudit(tx, actor, [{ entity: "committee", entityId: memberId, entityLabel: rows[0].email, action: "update", field: "active", newValue: String(active) }]);
    return ok({ id: memberId });
  });
}

export async function removeCommitteeMember(actor: ActorRef, memberId: string): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    if (await wouldDropBelowTwo(tx, memberId)) return fail("validation", TOO_FEW);
    const rows = await tx.delete(committeeMembers).where(eq(committeeMembers.id, memberId)).returning({ email: committeeMembers.email });
    if (!rows[0]) return fail("not_found", "Member not found.");
    await writeAudit(tx, actor, [{ entity: "committee", entityId: memberId, entityLabel: rows[0].email, action: "soft_delete" }]);
    return ok({ id: memberId });
  });
}

export async function recordExport(actor: ActorRef, label: string, rowCount: number): Promise<ActionResult<{ recorded: true }>> {
  await withTx(async (tx) => {
    await writeAudit(tx, actor, [{ entity: "export", entityId: label, entityLabel: label, action: "export", newValue: `rows=${rowCount}` }]);
  });
  return ok({ recorded: true as const });
}
