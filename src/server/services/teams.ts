import "server-only";
import { and, count, eq, isNull, sql } from "drizzle-orm";
import { registrations, teamMembers, teams } from "@/db/schema";
import { withTx } from "@/db/tx";
import type { ActionContext, ActionResult, PaymentStatus } from "@/lib/types";
import { insertRegistration } from "@/server/services/registrations";
import { asStudent, fail, lockEvent, ok, randomCode, seatsTakenInTx, type Tx } from "@/server/event-sql";

export interface CreateTeamData {
  teamId: string;
  joinCode: string;
  registrationId: string;
  shortCode: string;
  paymentStatus: PaymentStatus;
  reachedCapacity: boolean;
}

function teamNameKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

/** The captain's CURRENT team: only a team with an active registration counts. */
async function findCaptainTeam(tx: Tx, eventId: string, userId: string) {
  const rows = await tx
    .select({ id: teams.id, registrationId: registrations.id, paymentStatus: registrations.paymentStatus })
    .from(teams)
    .innerJoin(registrations, and(eq(registrations.teamId, teams.id), eq(registrations.status, "active")))
    .where(and(eq(teams.eventId, eventId), eq(teams.captainUserId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Every team/registration write for an event takes the EVENT row lock first (see lockEvent),
 * so no separate team lock is needed and lock ordering can never deadlock.
 */
export async function createSelfTeam(
  ctx: ActionContext,
  input: { eventId: string; name: string },
): Promise<ActionResult<CreateTeamData>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can create a team.");
  if (!s.year) return fail("validation", "Confirm your batch first, then create a team.");
  const student = { ...s, year: s.year };
  const name = input.name.trim().replace(/\s+/g, " ");

  return withTx(async (tx): Promise<ActionResult<CreateTeamData>> => {
    const ev = await lockEvent(tx, input.eventId);
    if (!ev || ev.deleted) return fail("not_found", "Event not found.");
    if (ev.mode !== "self_teams") return fail("validation", "This event doesn't use self-formed teams.");

    const memberRows = await tx
      .select({ id: teamMembers.id })
      .from(teamMembers)
      .where(and(eq(teamMembers.eventId, ev.id), eq(teamMembers.userId, s.id), isNull(teamMembers.removedAt)))
      .limit(1);
    if (memberRows[0]) return fail("duplicate", "You are already in a team for this event.");
    if (!ev.windowOpen) return fail("closed", "Registration is closed for this event.");

    const taken = await seatsTakenInTx(tx, ev); // capacity counts TEAMS (one registration per team)
    if (ev.maxCapacity !== null && taken >= ev.maxCapacity) return fail("full", "This event is full.");

    const teamRows = await tx
      .insert(teams)
      .values({
        eventId: ev.id,
        name,
        nameKey: teamNameKey(name),
        kind: "self",
        captainUserId: s.id,
        joinCode: randomCode(6),
      })
      .returning({ id: teams.id, joinCode: teams.joinCode });
    const team = teamRows[0];
    if (!team || !team.joinCode) throw new Error("team insert returned no row");

    await tx.insert(teamMembers).values({
      teamId: team.id,
      eventId: ev.id,
      userId: s.id,
      name: s.name,
      year: student.year,
    });
    const reg = await insertRegistration(tx, ev, student, { skill: null, playerRole: null, teamId: team.id });

    return ok({
      teamId: team.id,
      joinCode: team.joinCode,
      registrationId: reg.id,
      shortCode: reg.shortCode,
      paymentStatus: reg.paymentStatus,
      reachedCapacity: ev.maxCapacity !== null && taken + 1 >= ev.maxCapacity,
    });
  });
}

export async function joinTeamByCode(
  ctx: ActionContext,
  input: { eventId: string; code: string },
): Promise<ActionResult<{ teamId: string }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can join a team.");
  if (!s.year) return fail("validation", "Confirm your batch first, then join a team.");
  const year = s.year;

  return withTx(async (tx): Promise<ActionResult<{ teamId: string }>> => {
    const ev = await lockEvent(tx, input.eventId);
    if (!ev || ev.deleted) return fail("not_found", "Event not found.");
    if (ev.mode !== "self_teams") return fail("validation", "This event doesn't use self-formed teams.");
    if (!ev.windowOpen) return fail("closed", "Registration is closed for this event.");
    if (ev.maxTeamSize === null) throw new Error("self_teams event without max_team_size");

    const mine = await tx
      .select({ id: teamMembers.id })
      .from(teamMembers)
      .where(and(eq(teamMembers.eventId, ev.id), eq(teamMembers.userId, s.id), isNull(teamMembers.removedAt)))
      .limit(1);
    if (mine[0]) return fail("duplicate", "You are already in a team for this event.");

    const teamRows = await tx
      .select({ id: teams.id, locked: teams.joinCodeLocked })
      .from(teams)
      .where(and(eq(teams.eventId, ev.id), eq(teams.joinCode, input.code)))
      .limit(1);
    const team = teamRows[0];
    if (!team) return fail("not_found", "Invalid code.");
    if (team.locked) return fail("closed", "This team is not accepting new members.");

    const sizeRows = await tx
      .select({ n: count() })
      .from(teamMembers)
      .where(and(eq(teamMembers.teamId, team.id), isNull(teamMembers.removedAt)));
    if (Number(sizeRows[0]?.n ?? 0) >= ev.maxTeamSize) return fail("full", "This team is full.");

    await tx.insert(teamMembers).values({
      teamId: team.id,
      eventId: ev.id,
      userId: s.id,
      name: s.name,
      year,
    });
    return ok({ teamId: team.id });
  });
}

export async function leaveTeam(
  ctx: ActionContext,
  input: { eventId: string },
): Promise<ActionResult<{ left: true }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can do this.");

  return withTx(async (tx): Promise<ActionResult<{ left: true }>> => {
    const ev = await lockEvent(tx, input.eventId);
    if (!ev) return fail("not_found", "Event not found.");
    if (!ev.windowOpen) return fail("closed", "Registration has closed. Ask the committee to change your team.");

    const rows = await tx
      .select({ memberId: teamMembers.id, captainUserId: teams.captainUserId })
      .from(teamMembers)
      .innerJoin(teams, eq(teams.id, teamMembers.teamId))
      .where(and(eq(teamMembers.eventId, ev.id), eq(teamMembers.userId, s.id), isNull(teamMembers.removedAt)))
      .limit(1);
    const row = rows[0];
    if (!row) return fail("not_found", "You are not in a team for this event.");
    if (row.captainUserId === s.id) return fail("validation", "Captains withdraw the whole team instead.");

    await tx.update(teamMembers).set({ removedAt: sql`now()` }).where(eq(teamMembers.id, row.memberId));
    return ok({ left: true as const });
  });
}

export async function withdrawTeam(
  ctx: ActionContext,
  input: { eventId: string },
): Promise<ActionResult<{ refundPending: boolean }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can do this.");

  return withTx(async (tx): Promise<ActionResult<{ refundPending: boolean }>> => {
    const ev = await lockEvent(tx, input.eventId);
    if (!ev) return fail("not_found", "Event not found.");

    const team = await findCaptainTeam(tx, ev.id, s.id);
    if (!team) return fail("not_found", "You are not a team captain for this event.");
    const reg = { id: team.registrationId, paymentStatus: team.paymentStatus };
    if (!ev.windowOpen) return fail("closed", "Registration has closed. Ask the committee to change your team.");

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
    await tx
      .update(teamMembers)
      .set({ removedAt: sql`now()` })
      .where(and(eq(teamMembers.teamId, team.id), isNull(teamMembers.removedAt)));
    // Lock the code and free the team name for reuse.
    await tx
      .update(teams)
      .set({ joinCodeLocked: true, nameKey: sql`${teams.nameKey} || '#' || ${teams.id}::text` })
      .where(eq(teams.id, team.id));
    return ok({ refundPending });
  });
}

export async function setJoinCodeLocked(
  ctx: ActionContext,
  input: { eventId: string; locked: boolean },
): Promise<ActionResult<{ locked: boolean }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can do this.");

  return withTx(async (tx): Promise<ActionResult<{ locked: boolean }>> => {
    const ev = await lockEvent(tx, input.eventId);
    if (!ev) return fail("not_found", "Event not found.");
    const team = await findCaptainTeam(tx, ev.id, s.id);
    if (!team) return fail("not_found", "You are not a team captain for this event.");
    await tx.update(teams).set({ joinCodeLocked: input.locked }).where(eq(teams.id, team.id));
    return ok({ locked: input.locked });
  });
}

export async function removeTeamMember(
  ctx: ActionContext,
  input: { eventId: string; userId: string },
): Promise<ActionResult<{ removed: true }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can do this.");
  if (input.userId === s.id) return fail("validation", "Captains withdraw the whole team instead.");

  return withTx(async (tx): Promise<ActionResult<{ removed: true }>> => {
    const ev = await lockEvent(tx, input.eventId);
    if (!ev) return fail("not_found", "Event not found.");
    if (!ev.windowOpen) return fail("closed", "Registration has closed. Ask the committee to change your team.");

    const team = await findCaptainTeam(tx, ev.id, s.id);
    if (!team) return fail("not_found", "You are not a team captain for this event.");

    const updated = await tx
      .update(teamMembers)
      .set({ removedAt: sql`now()` })
      .where(and(eq(teamMembers.teamId, team.id), eq(teamMembers.userId, input.userId), isNull(teamMembers.removedAt)))
      .returning({ id: teamMembers.id });
    if (!updated[0]) return fail("not_found", "That member is not on your team.");
    return ok({ removed: true as const });
  });
}
