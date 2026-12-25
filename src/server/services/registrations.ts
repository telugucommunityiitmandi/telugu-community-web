import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { registrations } from "@/db/schema";
import { withTx } from "@/db/tx";
import { getSeatSnapshot } from "@/lib/cache";
import type { AcademicYear, ActionContext, ActionResult, PaymentStatus, SkillLevel } from "@/lib/types";
import {
  asStudent,
  fail,
  lockEvent,
  ok,
  randomCode,
  seatsTakenInTx,
  type LockedEvent,
  type StudentViewer,
  type Tx,
} from "@/server/event-sql";

export interface RegisterData {
  registrationId: string;
  shortCode: string;
  paymentStatus: PaymentStatus;
  reachedCapacity: boolean;
}

/** Inserts the registration row (individual, core_teams, or a self-team captain). Call under the event lock. */
export async function insertRegistration(
  tx: Tx,
  ev: LockedEvent,
  s: StudentViewer & { year: AcademicYear },
  extra: { skill: SkillLevel | null; playerRole: string | null; teamId: string | null },
): Promise<{ id: string; shortCode: string; paymentStatus: PaymentStatus }> {
  const paid = ev.paymentAmountInr !== null && ev.payeeUpiId !== null;
  const rows = await tx
    .insert(registrations)
    .values({
      eventId: ev.id,
      userId: s.id,
      userName: s.name,
      userEmail: s.email,
      year: s.year,
      skill: extra.skill,
      playerRole: extra.playerRole,
      teamId: extra.teamId,
      shortCode: randomCode(6),
      paymentStatus: paid ? "awaiting_utr" : "not_required",
      paymentAmountInr: paid ? ev.paymentAmountInr : null,
      payeeUpiId: paid ? ev.payeeUpiId : null,
    })
    .returning({ id: registrations.id, shortCode: registrations.shortCode, paymentStatus: registrations.paymentStatus });
  const row = rows[0];
  if (!row) throw new Error("registration insert returned no row");
  return row;
}

export async function registerForEvent(
  ctx: ActionContext,
  input: { eventId: string; skill?: SkillLevel | undefined; playerRole?: string | undefined },
): Promise<ActionResult<RegisterData>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can register.");
  if (!s.year) return fail("validation", "Confirm your batch first, then register.");
  const student = { ...s, year: s.year };

  // Fast path: when the cached snapshot says Full, skip the transaction (cheap rejection under a rush),
  // but still honour an already-active registration so a double click stays idempotent.
  const snapshot = await getSeatSnapshot(input.eventId);
  if (snapshot.full) {
    const rows = await db
      .select({ id: registrations.id, shortCode: registrations.shortCode, paymentStatus: registrations.paymentStatus })
      .from(registrations)
      .where(
        and(eq(registrations.eventId, input.eventId), eq(registrations.userId, s.id), eq(registrations.status, "active")),
      )
      .limit(1);
    const existing = rows[0];
    if (existing) {
      return ok({ registrationId: existing.id, shortCode: existing.shortCode, paymentStatus: existing.paymentStatus, reachedCapacity: false });
    }
    return fail("full", "This event is full.");
  }

  return withTx(async (tx): Promise<ActionResult<RegisterData>> => {
    const ev = await lockEvent(tx, input.eventId); // statement 1: lock + window (DB clock)
    if (!ev || ev.deleted) return fail("not_found", "Event not found.");
    if (ev.mode !== "individual" && ev.mode !== "core_teams") {
      return fail("validation", "This event doesn't use individual registration.");
    }

    const existingRows = await tx
      .select({ id: registrations.id, shortCode: registrations.shortCode, paymentStatus: registrations.paymentStatus })
      .from(registrations)
      .where(
        and(eq(registrations.eventId, ev.id), eq(registrations.userId, s.id), eq(registrations.status, "active")),
      )
      .limit(1);
    const existing = existingRows[0];
    if (existing) {
      return ok({ registrationId: existing.id, shortCode: existing.shortCode, paymentStatus: existing.paymentStatus, reachedCapacity: false });
    }

    if (!ev.windowOpen) return fail("closed", "Registration is closed for this event.");

    const taken = await seatsTakenInTx(tx, ev); // statement 3: count in a SEPARATE statement
    if (ev.maxCapacity !== null && taken >= ev.maxCapacity) return fail("full", "This event is full.");

    const row = await insertRegistration(tx, ev, student, {
      skill: ev.mode === "core_teams" ? (input.skill ?? null) : null,
      playerRole: ev.mode === "core_teams" ? (input.playerRole ?? null) : null,
      teamId: null,
    });
    return ok({
      registrationId: row.id,
      shortCode: row.shortCode,
      paymentStatus: row.paymentStatus,
      reachedCapacity: ev.maxCapacity !== null && taken + 1 >= ev.maxCapacity,
    });
  });
}

export async function withdrawRegistration(
  ctx: ActionContext,
  input: { eventId: string },
): Promise<ActionResult<{ refundPending: boolean }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can do this.");

  return withTx(async (tx): Promise<ActionResult<{ refundPending: boolean }>> => {
    const ev = await lockEvent(tx, input.eventId);
    if (!ev) return fail("not_found", "Event not found.");

    const rows = await tx
      .select({ id: registrations.id, teamId: registrations.teamId, paymentStatus: registrations.paymentStatus })
      .from(registrations)
      .where(
        and(eq(registrations.eventId, ev.id), eq(registrations.userId, s.id), eq(registrations.status, "active")),
      )
      .limit(1);
    const reg = rows[0];
    if (!reg) return fail("not_found", "You are not registered for this event.");
    if (reg.teamId !== null) return fail("validation", "Captains withdraw the whole team instead.");
    if (!ev.windowOpen) {
      return fail("closed", "Registration has closed. Ask the committee to change your registration.");
    }

    const refundPending = reg.paymentStatus === "pending_verification" || reg.paymentStatus === "verified";
    await tx
      .update(registrations)
      .set({
        status: "withdrawn",
        withdrawnAt: sql`now()`,
        withdrawnById: s.id,
        withdrawnByName: s.name,
        withdrawnByRole: s.role,
        paymentStatus: refundPending ? "refund_pending" : reg.paymentStatus,
      })
      .where(eq(registrations.id, reg.id));
    return ok({ refundPending });
  });
}

export async function submitUtr(
  ctx: ActionContext,
  input: { eventId: string; utr: string },
): Promise<ActionResult<{ paymentStatus: "pending_verification" }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can do this.");

  return withTx(async (tx): Promise<ActionResult<{ paymentStatus: "pending_verification" }>> => {
    // One atomic statement: only an ACTIVE registration still awaiting a UTR, inside its seat-hold window.
    const updated = await tx
      .update(registrations)
      .set({ utr: input.utr, paymentStatus: "pending_verification", paymentSubmittedAt: sql`now()` })
      .where(
        and(
          eq(registrations.eventId, input.eventId),
          eq(registrations.userId, s.id),
          eq(registrations.status, "active"),
          eq(registrations.paymentStatus, "awaiting_utr"),
          sql`${registrations.createdAt} > now() - make_interval(hours => (
                select e.seat_hold_hours from events e where e.id = ${registrations.eventId}))`,
        ),
      )
      .returning({ id: registrations.id });
    if (updated[0]) return ok({ paymentStatus: "pending_verification" as const });

    // Explain why nothing changed.
    const rows = await tx
      .select({ paymentStatus: registrations.paymentStatus })
      .from(registrations)
      .where(
        and(eq(registrations.eventId, input.eventId), eq(registrations.userId, s.id), eq(registrations.status, "active")),
      )
      .limit(1);
    const reg = rows[0];
    if (!reg) return fail("not_found", "You are not registered for this event.");
    switch (reg.paymentStatus) {
      case "not_required":
        return fail("validation", "No payment is needed for this registration.");
      case "awaiting_utr":
        return fail("closed", "Your payment window expired. Withdraw and register again if seats are still open.");
      case "rejected":
        return fail("validation", "Your payment was rejected. Contact the committee, or withdraw and register again.");
      default:
        return fail("validation", "A payment reference was already submitted.");
    }
  });
}
