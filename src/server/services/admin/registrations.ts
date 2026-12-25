import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import { registrations, teamMembers, teams } from "@/db/schema";
import { withTx } from "@/db/tx";
import type { ActionResult, ActorRef, PaymentStatus } from "@/lib/types";
import { writeAudit } from "@/server/audit";
import { fail, lockEvent, ok, type Tx } from "@/server/event-sql";

export type PaymentDecision = "verify" | "reject" | "reopen" | "refunded";

const TRANSITIONS: Record<PaymentDecision, { from: PaymentStatus; to: PaymentStatus }> = {
  verify: { from: "pending_verification", to: "verified" },
  reject: { from: "pending_verification", to: "rejected" },
  reopen: { from: "verified", to: "pending_verification" },
  refunded: { from: "refund_pending", to: "refunded" },
};

/** Locks the event first (same order as student writes), then reads the row fresh. */
async function lockRegistration(tx: Tx, registrationId: string) {
  const found = (await tx.select({ eventId: registrations.eventId }).from(registrations).where(eq(registrations.id, registrationId)))[0];
  if (!found) return null;
  await lockEvent(tx, found.eventId);
  return (await tx.select().from(registrations).where(eq(registrations.id, registrationId)))[0] ?? null;
}

export async function setPayment(
  actor: ActorRef,
  registrationId: string,
  decision: PaymentDecision,
): Promise<ActionResult<{ eventId: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ eventId: string }>> => {
    const reg = await lockRegistration(tx, registrationId);
    if (!reg) return fail("not_found", "Registration not found.");
    const { from, to } = TRANSITIONS[decision];
    if (reg.paymentStatus !== from) return fail("conflict", "Payment status has changed. Refresh and try again.");
    const verified = to === "verified";
    await tx
      .update(registrations)
      .set({
        paymentStatus: to,
        paymentVerifiedAt: verified ? new Date() : null,
        paymentVerifiedById: verified ? actor.id : null,
        paymentVerifiedByName: verified ? actor.name : null,
        paymentVerifiedByRole: verified ? actor.role : null,
      })
      .where(eq(registrations.id, registrationId));
    await writeAudit(tx, actor, [
      { entity: "registration", entityId: registrationId, entityLabel: reg.userName, action: "update", field: "paymentStatus", oldValue: from, newValue: to },
    ]);
    return ok({ eventId: reg.eventId });
  });
}

export async function setCheckIn(actor: ActorRef, registrationId: string, checkedIn: boolean): Promise<ActionResult<{ eventId: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ eventId: string }>> => {
    const reg = await lockRegistration(tx, registrationId);
    if (!reg || reg.status !== "active") return fail("not_found", "Active registration not found.");
    await tx
      .update(registrations)
      .set({
        checkedInAt: checkedIn ? new Date() : null,
        checkedInById: checkedIn ? actor.id : null,
        checkedInByName: checkedIn ? actor.name : null,
        checkedInByRole: checkedIn ? actor.role : null,
      })
      .where(eq(registrations.id, registrationId));
    await writeAudit(tx, actor, [
      { entity: "registration", entityId: registrationId, entityLabel: reg.userName, action: "update", field: "checkedIn", newValue: String(checkedIn) },
    ]);
    return ok({ eventId: reg.eventId });
  });
}

/** Admins may withdraw after the cutoff. A captain's withdrawal disbands the team. */
export async function adminWithdraw(actor: ActorRef, registrationId: string): Promise<ActionResult<{ eventId: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ eventId: string }>> => {
    const reg = await lockRegistration(tx, registrationId);
    if (!reg || reg.status !== "active") return fail("not_found", "Active registration not found.");
    const refund = reg.paymentStatus === "pending_verification" || reg.paymentStatus === "verified";
    await tx
      .update(registrations)
      .set({
        status: "withdrawn",
        withdrawnAt: new Date(),
        withdrawnById: actor.id,
        withdrawnByName: actor.name,
        withdrawnByRole: actor.role,
        paymentStatus: refund ? "refund_pending" : reg.paymentStatus,
      })
      .where(eq(registrations.id, registrationId));
    if (reg.teamId) {
      await tx.update(teamMembers).set({ removedAt: new Date() }).where(and(eq(teamMembers.teamId, reg.teamId), isNull(teamMembers.removedAt)));
      await tx
        .update(teams)
        .set({ joinCodeLocked: true, nameKey: sql`${teams.nameKey} || '#' || ${teams.id}::text` })
        .where(eq(teams.id, reg.teamId));
    } else {
      // Individual/core-team player: also drop them from any drafted team.
      await tx
        .update(teamMembers)
        .set({ removedAt: new Date() })
        .where(and(eq(teamMembers.eventId, reg.eventId), eq(teamMembers.userId, reg.userId), isNull(teamMembers.removedAt)));
    }
    await writeAudit(tx, actor, [
      { entity: "registration", entityId: registrationId, entityLabel: reg.userName, action: "update", field: "status", oldValue: "active", newValue: "withdrawn" },
    ]);
    return ok({ eventId: reg.eventId });
  });
}
