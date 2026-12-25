import "server-only";
import { and, asc, count, eq, getTableColumns, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, registrations, teamMembers, teams } from "@/db/schema";
import type {
  ActionContext,
  ActionResult,
  ActorRef,
  MyEventState,
  Registration,
  SkillLevel,
  Team,
} from "@/lib/types";
import { fail, ok, seatsTakenWhere } from "@/server/event-sql";

type RegistrationRow = typeof registrations.$inferSelect;

function actor(id: string | null, name: string | null, role: ActorRef["role"] | null): ActorRef | null {
  return id && name && role ? { id, name, role } : null;
}

function skillLevel(value: number | null): SkillLevel | null {
  return value === 1 || value === 2 || value === 3 ? value : null;
}

function toRegistration(r: RegistrationRow): Registration {
  return {
    id: r.id,
    eventId: r.eventId,
    userId: r.userId,
    userName: r.userName,
    userEmail: r.userEmail,
    year: r.year,
    skill: skillLevel(r.skill),
    playerRole: r.playerRole,
    teamId: r.teamId,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    withdrawnAt: r.withdrawnAt?.toISOString() ?? null,
    withdrawnBy: actor(r.withdrawnById, r.withdrawnByName, r.withdrawnByRole),
    payment:
      r.paymentStatus === "not_required"
        ? null
        : {
            status: r.paymentStatus,
            amountInr: r.paymentAmountInr ?? 0,
            payeeUpiId: r.payeeUpiId ?? "",
            utr: r.utr,
            submittedAt: r.paymentSubmittedAt?.toISOString() ?? null,
            verifiedAt: r.paymentVerifiedAt?.toISOString() ?? null,
            verifiedBy: actor(r.paymentVerifiedById, r.paymentVerifiedByName, r.paymentVerifiedByRole),
          },
    checkedInAt: r.checkedInAt?.toISOString() ?? null,
    checkedInBy: actor(r.checkedInById, r.checkedInByName, r.checkedInByRole),
  };
}

/** The viewer's own team (if any). The join code is returned to the captain only. */
async function loadTeam(eventId: string, userId: string): Promise<Team | null> {
  const mine = await db
    .select({
      id: teams.id,
      name: teams.name,
      kind: teams.kind,
      captainUserId: teams.captainUserId,
      joinCode: teams.joinCode,
      joinCodeLocked: teams.joinCodeLocked,
    })
    .from(teamMembers)
    .innerJoin(teams, eq(teams.id, teamMembers.teamId))
    .where(and(eq(teamMembers.eventId, eventId), eq(teamMembers.userId, userId), isNull(teamMembers.removedAt)))
    .limit(1);
  const team = mine[0];
  if (!team) return null;

  const members = await db
    .select()
    .from(teamMembers)
    .where(and(eq(teamMembers.teamId, team.id), isNull(teamMembers.removedAt)))
    .orderBy(asc(teamMembers.joinedAt));

  return {
    id: team.id,
    eventId,
    name: team.name,
    kind: team.kind,
    captainUserId: team.captainUserId,
    joinCode: team.captainUserId === userId ? team.joinCode : null,
    joinCodeLocked: team.joinCodeLocked,
    members: members.map((m) => ({
      userId: m.userId,
      name: m.name,
      year: m.year,
      skill: skillLevel(m.skill),
      joinedAt: m.joinedAt.toISOString(),
    })),
  };
}

/**
 * Viewer-scoped and never cached. Payee details are returned only to a viewer who has their
 * OWN active registration that still involves a payment (never to other signed-in users).
 */
export async function loadMyEventState(ctx: ActionContext, eventId: string): Promise<ActionResult<MyEventState>> {
  const userId = ctx.viewer.id;
  if (!userId) return fail("unauthenticated", "Sign in to continue.");

  const eventRows = await db
    .select({
      maxCapacity: events.maxCapacity,
      paymentAmountInr: events.paymentAmountInr,
      payeeName: events.payeeName,
      payeeUpiId: events.payeeUpiId,
      seatHoldHours: events.seatHoldHours,
      deletedAt: events.deletedAt,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  const ev = eventRows[0];
  if (!ev || ev.deletedAt) return fail("not_found", "Event not found.");

  const [seatRows, regRows, team] = await Promise.all([
    db.select({ n: count() }).from(registrations).where(seatsTakenWhere(eventId, ev.seatHoldHours)),
    db
      .select({
        ...getTableColumns(registrations),
        holdLive: sql<boolean>`${registrations.createdAt} > now() - make_interval(hours => ${ev.seatHoldHours}::int)`,
      })
      .from(registrations)
      .where(
        and(eq(registrations.eventId, eventId), eq(registrations.userId, userId), eq(registrations.status, "active")),
      )
      .limit(1),
    loadTeam(eventId, userId),
  ]);

  const taken = Number(seatRows[0]?.n ?? 0);
  const row = regRows[0];
  // Show "pay now" details only while a payment is actually due: never for expired, submitted or rejected ones.
  const needsPayee = row !== undefined && row.paymentStatus === "awaiting_utr" && row.holdLive;

  const payee =
    row && needsPayee && row.payeeUpiId && row.paymentAmountInr !== null
      ? {
          // The collector can rotate: earlier registrants keep the payee snapshotted on their row.
          payeeName: ev.payeeUpiId === row.payeeUpiId ? (ev.payeeName ?? "Event collector") : "Event collector",
          payeeUpiId: row.payeeUpiId,
          amountInr: row.paymentAmountInr,
          reference: row.shortCode, // goes into the UPI note (tn) so the collector can match it
        }
      : null;

  return ok({
    registration: row ? toRegistration(row) : null,
    team,
    payee,
    seats: { taken, capacity: ev.maxCapacity, full: ev.maxCapacity !== null && taken >= ev.maxCapacity },
  });
}
