import "server-only";

import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import {
  DataIntegrityError,
  iso,
  toPublicAlumniProfile,
  toPublicEvent,
  toPublicEventResult,
  toPublicFestival,
  toPublicTeamSet,
} from "@/db/mappers";
import { db } from "@/db";
import {
  alumniProfiles,
  committeeMembers,
  communityMembers,
  events,
  festivals,
  registrations,
  resultPlacements,
  results,
  teamMembers,
  teamSets,
  teams,
  terms,
} from "@/db/schema";
import type {
  AlumniProfile,
  EventResult,
  PublicFestival,
  PublicFestivalEvent,
  Team,
  TeamMember,
  TeamSet,
  Term,
} from "@/lib/types";
import { getCurrentTerm, getEffectiveTimes } from "@/lib/time";

export const tags = {
  catalog: "catalog",
  teams: (eventId: string) => `teams:${eventId}`,
  results: (eventId: string) => `results:${eventId}`,
  alumni: "alumni",
  advisor: "advisor",
  seats: (eventId: string) => `seats:${eventId}`,
} as const;

const catalogCacheLife = { stale: 60, revalidate: 3600, expire: 86400 };

function toPublicTerm(row: typeof terms.$inferSelect): Term {
  return {
    id: row.id,
    label: row.label,
    academicYear: row.academicYear,
    kind: row.kind,
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
  };
}

function skillLevel(value: number | null, field: string): 1 | 2 | 3 | null {
  if (value === null || value === 1 || value === 2 || value === 3) return value;
  throw new DataIntegrityError(`${field} has an invalid skill level.`);
}

function toPublicTeamMember(
  row: typeof teamMembers.$inferSelect,
): TeamMember {
  return {
    userId: row.userId,
    name: row.name,
    year: row.year,
    skill: skillLevel(row.skill, `Team member ${row.id}`),
    joinedAt: iso(row.joinedAt),
  };
}

function toPublicTeam(
  row: typeof teams.$inferSelect,
  members: TeamMember[],
): Team {
  return {
    id: row.id,
    eventId: row.eventId,
    name: row.name,
    kind: row.kind,
    captainUserId: row.captainUserId,
    joinCode: row.joinCode,
    joinCodeLocked: row.joinCodeLocked,
    members,
  };
}

export async function getTerms(): Promise<Term[]> {
  "use cache";
  cacheLife(catalogCacheLife);
  cacheTag(tags.catalog);

  const rows = await db.select().from(terms).orderBy(asc(terms.startsAt));
  return rows.map(toPublicTerm);
}

export async function getFestivals(): Promise<PublicFestival[]> {
  "use cache";
  cacheLife(catalogCacheLife);
  cacheTag(tags.catalog);

  const rows = await db
    .select()
    .from(festivals)
    .where(isNull(festivals.deletedAt))
    .orderBy(asc(festivals.startsAt));
  return rows.map(toPublicFestival);
}

export async function getFestival(id: string): Promise<PublicFestival | null> {
  "use cache";
  cacheLife(catalogCacheLife);
  cacheTag(tags.catalog);

  const [row] = await db
    .select()
    .from(festivals)
    .where(and(eq(festivals.id, id), isNull(festivals.deletedAt)))
    .limit(1);
  return row ? toPublicFestival(row) : null;
}

export async function getEvents(
  festivalId: string | null = null,
): Promise<PublicFestivalEvent[]> {
  "use cache";
  cacheLife(catalogCacheLife);
  cacheTag(tags.catalog);

  const conditions = [isNull(events.deletedAt)];
  if (festivalId !== null) conditions.push(eq(events.festivalId, festivalId));
  const rows = await db
    .select()
    .from(events)
    .where(and(...conditions))
    .orderBy(asc(events.startsAt));
  return rows.map(toPublicEvent);
}

export async function getEvent(id: string): Promise<PublicFestivalEvent | null> {
  "use cache";
  cacheLife(catalogCacheLife);
  cacheTag(tags.catalog);

  const [row] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, id), isNull(events.deletedAt)))
    .limit(1);
  return row ? toPublicEvent(row) : null;
}

export async function getPublishedTeamSet(
  eventId: string,
): Promise<TeamSet | null> {
  "use cache";
  cacheLife(catalogCacheLife);
  cacheTag(tags.teams(eventId));

  const [row] = await db
    .select()
    .from(teamSets)
    .where(and(eq(teamSets.eventId, eventId), eq(teamSets.published, true)))
    .limit(1);
  if (!row) return null;

  const teamRows = await db
    .select()
    .from(teams)
    .where(eq(teams.eventId, eventId))
    .orderBy(asc(teams.name));
  const memberRows = await db
    .select()
    .from(teamMembers)
    .where(and(eq(teamMembers.eventId, eventId), isNull(teamMembers.removedAt)))
    .orderBy(asc(teamMembers.joinedAt));
  const membersByTeam = new Map<string, TeamMember[]>();
  for (const memberRow of memberRows) {
    const members = membersByTeam.get(memberRow.teamId) ?? [];
    members.push(toPublicTeamMember(memberRow));
    membersByTeam.set(memberRow.teamId, members);
  }
  const eventTeams = teamRows.map((teamRow) =>
    toPublicTeam(teamRow, membersByTeam.get(teamRow.id) ?? []),
  );
  const generatedByRole =
    row.generatedById === null && row.generatedByName === null ? null : "admin";
  return toPublicTeamSet(row, eventTeams, generatedByRole);
}

export async function getPublishedResult(
  eventId: string,
): Promise<EventResult | null> {
  "use cache";
  cacheLife(catalogCacheLife);
  cacheTag(tags.results(eventId));

  const [row] = await db
    .select()
    .from(results)
    .where(and(eq(results.eventId, eventId), eq(results.published, true)))
    .limit(1);
  if (!row) return null;

  const placements = await db
    .select()
    .from(resultPlacements)
    .where(eq(resultPlacements.eventId, eventId))
    .orderBy(asc(resultPlacements.rank));
  return toPublicEventResult(row, placements);
}

export async function getApprovedAlumni(): Promise<AlumniProfile[]> {
  "use cache";
  cacheLife(catalogCacheLife);
  cacheTag(tags.alumni);

  const rows = await db
    .select()
    .from(alumniProfiles)
    .where(eq(alumniProfiles.status, "approved"))
    .orderBy(asc(alumniProfiles.batch));
  return rows.map(toPublicAlumniProfile);
}

export async function getFacultyAdvisor(): Promise<{ name: string } | null> {
  "use cache";
  cacheLife(catalogCacheLife);
  cacheTag(tags.advisor);

  const [advisor] = await db
    .select({ name: committeeMembers.name })
    .from(committeeMembers)
    .where(
      and(
        eq(committeeMembers.role, "advisor"),
        eq(committeeMembers.active, true),
      ),
    )
    .orderBy(asc(committeeMembers.addedAt))
    .limit(1);
  return advisor ?? null;
}

export async function getCommunityMemberCount(): Promise<number> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });

  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(communityMembers)
    .where(isNull(communityMembers.leftAt));
  if (!row) throw new Error("Community member count query returned no result.");
  return row.count;
}

export interface SeatSnapshot {
  taken: number;
  capacity: number | null;
  full: boolean;
}

export async function getSeatSnapshot(eventId: string): Promise<SeatSnapshot> {
  "use cache";
  cacheLife({ stale: 15, revalidate: 15, expire: 60 });
  cacheTag(tags.seats(eventId));

  const [row] = await db
    .select({
      taken: sql<number>`count(${registrations.id}) FILTER (
        WHERE ${registrations.status} = 'active'
          AND (
            ${registrations.paymentStatus} IN ('not_required', 'pending_verification', 'verified')
            OR (
              ${registrations.paymentStatus} = 'awaiting_utr'
              AND ${registrations.createdAt} > now() - make_interval(hours => ${events.seatHoldHours})
            )
          )
      )::int`,
      capacity: events.maxCapacity,
    })
    .from(events)
    .leftJoin(registrations, eq(registrations.eventId, events.id))
    .where(and(eq(events.id, eventId), isNull(events.deletedAt)))
    .groupBy(events.id);
  if (!row) throw new Error(`Event ${eventId} was not found for its seat snapshot.`);

  return {
    taken: row.taken,
    capacity: row.capacity,
    full: row.capacity !== null && row.taken >= row.capacity,
  };
}

export async function getDefaultTermId(): Promise<string | null> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 3600, expire: 86400 });
  cacheTag(tags.catalog);

  const currentTerm = getCurrentTerm(await getTerms(), new Date());
  return currentTerm?.id ?? null;
}

export async function getFeaturedCandidates(): Promise<PublicFestivalEvent[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 900, expire: 3600 });
  cacheTag(tags.catalog);

  const events = await getEvents();
  const cutoff = Date.now() - 12 * 60 * 60 * 1000;
  const byEffectiveStart = (
    first: PublicFestivalEvent,
    second: PublicFestivalEvent,
  ) =>
    Date.parse(getEffectiveTimes(first).startsAt)
    - Date.parse(getEffectiveTimes(second).startsAt);
  const recent = events
    .filter((event) => Date.parse(getEffectiveTimes(event).endsAt) > cutoff)
    .sort(byEffectiveStart);
  const candidates = recent.slice(0, 6);

  if (candidates.length < 3) {
    const candidateIds = new Set(candidates.map((event) => event.id));
    const past = events
      .filter(
        (event) =>
          !candidateIds.has(event.id)
          && Date.parse(getEffectiveTimes(event).endsAt) <= cutoff,
      )
      .sort(
        (first, second) =>
          Date.parse(getEffectiveTimes(second).endsAt)
          - Date.parse(getEffectiveTimes(first).endsAt),
      );
    candidates.push(...past.slice(0, 3 - candidates.length));
  }

  return candidates.sort(byEffectiveStart);
}
