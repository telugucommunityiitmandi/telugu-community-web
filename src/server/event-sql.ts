import "server-only";
import { createHash, randomInt } from "node:crypto";
import { count, eq, sql, type SQL } from "drizzle-orm";
import { events, registrations } from "@/db/schema";
import type { withTx } from "@/db/tx";
import type { AcademicYear, ActionContext, ActionErrorCode, ActionResult } from "@/lib/types";

/** The transaction object handed to the callback of withTx(). */
export type Tx = Parameters<Parameters<typeof withTx>[0]>[0];

/* ───────────────────────────── results ───────────────────────────── */

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(code: ActionErrorCode, message: string): ActionResult<never> {
  return { ok: false, code, message };
}

/* ───────────────────────────── viewer ───────────────────────────── */

export interface StudentViewer {
  id: string;
  name: string;
  email: string;
  year: AcademicYear | null;
  role: "student" | "admin";
}

/** Students and core admins may use student features; advisors and guests may not. */
export function asStudent(ctx: ActionContext): StudentViewer | null {
  const v = ctx.viewer;
  if (!v.id || !v.email) return null;
  if (v.role !== "student" && v.role !== "admin") return null;
  return { id: v.id, name: v.name, email: v.email, year: v.year, role: v.role };
}

/* ───────────────────── event row lock + window check ───────────────────── */

/**
 * Locks the event row (serialises ALL registration/team writes for this event) and
 * evaluates the registration window with the DATABASE clock in the same statement.
 * Always call this first inside withTx(); count seats in a SEPARATE statement afterwards.
 */
export async function lockEvent(tx: Tx, eventId: string) {
  const rows = await tx
    .select({
      id: events.id,
      festivalId: events.festivalId,
      mode: events.registrationMode,
      maxCapacity: events.maxCapacity,
      minTeamSize: events.minTeamSize,
      maxTeamSize: events.maxTeamSize,
      paymentAmountInr: events.paymentAmountInr,
      payeeName: events.payeeName,
      payeeUpiId: events.payeeUpiId,
      seatHoldHours: events.seatHoldHours,
      deleted: sql<boolean>`${events.deletedAt} is not null`,
      windowOpen: sql<boolean>`coalesce(
        ${events.deletedAt} is null
        and ${events.manualStatus} is distinct from 'cancelled'
        and case ${events.regOverride}
              when 'open' then true
              when 'closed' then false
              else coalesce(${events.regOpensAt} <= now() and now() < ${events.regClosesAt}, false)
            end,
        false)`,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .for("update");
  return rows[0] ?? null;
}

export type LockedEvent = NonNullable<Awaited<ReturnType<typeof lockEvent>>>;

/** WHERE predicate for registrations that currently HOLD a seat (expired unpaid holds do not). */
export function seatsTakenWhere(eventId: string, holdHours: number): SQL {
  return sql`${registrations.eventId} = ${eventId}
    and ${registrations.status} = 'active'
    and (${registrations.paymentStatus} in ('not_required', 'pending_verification', 'verified')
         or (${registrations.paymentStatus} = 'awaiting_utr'
             and ${registrations.createdAt} > now() - make_interval(hours => ${holdHours}::int)))`;
}

/** Seats taken inside a transaction (call AFTER lockEvent, as a separate statement). */
export async function seatsTakenInTx(tx: Tx, ev: LockedEvent): Promise<number> {
  const rows = await tx
    .select({ n: count() })
    .from(registrations)
    .where(seatsTakenWhere(ev.id, ev.seatHoldHours));
  return Number(rows[0]?.n ?? 0);
}

/* ───────────────────────────── codes ───────────────────────────── */

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Unbiased random code from the unambiguous alphabet (no 0/O/1/I/L). */
export function randomCode(length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += CODE_ALPHABET.charAt(randomInt(CODE_ALPHABET.length));
  }
  return out;
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/* ─────────────────────── Postgres error mapping ─────────────────────── */

function readProp(e: unknown, key: "constraint" | "code"): string | null {
  let cur: unknown = e;
  for (let depth = 0; depth < 4 && cur !== null && typeof cur === "object"; depth += 1) {
    const value = (cur as Record<string, unknown>)[key];
    if (typeof value === "string") return value;
    cur = (cur as Record<string, unknown>)["cause"];
  }
  return null;
}

export function pgConstraint(e: unknown): string | null {
  return readProp(e, "constraint");
}

export function pgCode(e: unknown): string | null {
  return readProp(e, "code");
}

const CONSTRAINT_MESSAGES: Record<string, { code: ActionErrorCode; message: string }> = {
  registrations_utr_unique_per_payee: { code: "duplicate", message: "This UTR is already used." },
  registrations_one_active_per_user: { code: "duplicate", message: "You are already registered for this event." },
  team_members_one_active_team_per_event: { code: "duplicate", message: "You are already in a team for this event." },
  teams_name_unique_per_event: { code: "duplicate", message: "That team name is already taken." },
  teams_join_code_unique_per_event: { code: "conflict", message: "Please try again." },
  registrations_short_code_unique: { code: "conflict", message: "Please try again." },
  volunteer_one_active_per_festival: { code: "duplicate", message: "You are already signed up." },
};

/** Turns any thrown database error into a safe, user-friendly ActionResult. Never leaks SQL. */
export function mapUnexpected(e: unknown): ActionResult<never> {
  const constraint = pgConstraint(e);
  if (constraint) {
    const known = CONSTRAINT_MESSAGES[constraint];
    if (known) return fail(known.code, known.message);
  }
  const code = pgCode(e);
  if (code === "23505") return fail("duplicate", "That already exists.");
  if (code === "23514" || code === "23503") return fail("validation", "That request isn't valid.");
  if (code === "40001" || code === "40P01") return fail("conflict", "Please try again.");
  console.error("[action] unexpected failure", code ?? "no-code");
  return fail("unavailable", "Something went wrong. Please try again.");
}
