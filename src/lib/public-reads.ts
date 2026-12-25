import "server-only";

import { demoSeed } from "@/lib/mock-data";
import type {
  AlumniProfile,
  EventResult,
  PublicFestival,
  PublicFestivalEvent,
  TeamSet,
  Term,
} from "@/lib/types";
import { toPublicEvent, toPublicFestival } from "@/lib/public";
import { isDemoMode } from "@/lib/demo-mode";
import {
  getApprovedAlumni as getCachedApprovedAlumni,
  getCommunityMemberCount as getCachedCommunityMemberCount,
  getDefaultTermId as getCachedDefaultTermId,
  getEvent as getCachedEvent,
  getEvents as getCachedEvents,
  getFacultyAdvisor as getCachedFacultyAdvisor,
  getFeaturedCandidates as getCachedFeaturedCandidates,
  getFestival as getCachedFestival,
  getFestivals as getCachedFestivals,
  getPublishedResult as getCachedPublishedResult,
  getPublishedTeamSet as getCachedPublishedTeamSet,
  getSeatSnapshot as getCachedSeatSnapshot,
  getTerms as getCachedTerms,
  type SeatSnapshot,
} from "@/lib/cache";
import { getCurrentTerm, getEffectiveTimes } from "@/lib/time";

export interface PublicReadsNext {
  getTerms(): Promise<Term[]>;
  getFestivals(opts?: { includeDeleted?: boolean }): Promise<PublicFestival[]>;
  getFestival(id: string): Promise<PublicFestival | null>;
  getEvents(opts?: {
    festivalId?: string;
    includeDeleted?: boolean;
  }): Promise<PublicFestivalEvent[]>;
  getEvent(id: string): Promise<PublicFestivalEvent | null>;
  getPublishedTeamSet(eventId: string): Promise<TeamSet | null>;
  getPublishedResult(eventId: string): Promise<EventResult | null>;
  getApprovedAlumni(): Promise<AlumniProfile[]>;
  getCommunityMemberCount(): Promise<number>;
  getSeatSnapshot(eventId: string): Promise<SeatSnapshot>;
  getFacultyAdvisor(): Promise<{ name: string } | null>;
  getDefaultTermId(): Promise<string | null>;
  getFeaturedCandidates(): Promise<PublicFestivalEvent[]>;
}

function demoFeaturedCandidates(
  events: PublicFestivalEvent[],
): PublicFestivalEvent[] {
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

function getDemoSeatSnapshot(eventId: string): SeatSnapshot {
  const event = demoSeed.events.find(
    (candidate) => candidate.id === eventId && candidate.deletedAt === null,
  );
  if (!event) throw new Error(`Event ${eventId} was not found for its seat snapshot.`);

  const capacity =
    event.registration.mode === "none" || event.registration.mode === "external"
      ? null
      : event.registration.maxCapacity;
  const now = Date.now();
  const taken = demoSeed.registrations.filter((registration) => {
    if (registration.eventId !== eventId || registration.status !== "active") {
      return false;
    }
    if (registration.payment === null) return true;
    if (
      registration.payment?.status === "not_required"
      || registration.payment?.status === "pending_verification"
      || registration.payment?.status === "verified"
    ) {
      return true;
    }
    if (registration.payment?.status !== "awaiting_utr") return false;
    if (event.payment === null) {
      throw new Error(`Event ${eventId} is missing the payment config for its seat hold.`);
    }
    return Date.parse(registration.createdAt)
      > now - event.payment.seatHoldHours * 60 * 60 * 1000;
  }).length;

  return { taken, capacity, full: capacity !== null && taken >= capacity };
}

export const publicReads: PublicReadsNext = isDemoMode
  ? {
      async getTerms() {
        return demoSeed.terms;
      },
      async getFestivals() {
        return demoSeed.festivals
          .filter((festival) => festival.deletedAt === null)
          .map(toPublicFestival);
      },
      async getFestival(id) {
        const festival = demoSeed.festivals.find(
          (item) => item.id === id && item.deletedAt === null,
        );
        return festival ? toPublicFestival(festival) : null;
      },
      async getEvents(opts) {
        return demoSeed.events
          .filter(
            (event) =>
              event.deletedAt === null
              && (opts?.festivalId === undefined
                || event.festivalId === opts.festivalId),
          )
          .map(toPublicEvent);
      },
      async getEvent(id) {
        const event = demoSeed.events.find(
          (item) => item.id === id && item.deletedAt === null,
        );
        return event ? toPublicEvent(event) : null;
      },
      async getPublishedTeamSet(eventId) {
        return demoSeed.teamSets.find(
          (teamSet) => teamSet.eventId === eventId && teamSet.published,
        ) ?? null;
      },
      async getPublishedResult(eventId) {
        return demoSeed.results.find(
          (result) => result.eventId === eventId && result.published,
        ) ?? null;
      },
      async getApprovedAlumni() {
        return demoSeed.alumni.filter((profile) => profile.status === "approved");
      },
      async getCommunityMemberCount() {
        return demoSeed.communityMembers.filter((member) => member.leftAt === null)
          .length;
      },
      async getSeatSnapshot(eventId) {
        return getDemoSeatSnapshot(eventId);
      },
      async getFacultyAdvisor() {
        const advisor = demoSeed.committee.find(
          (member) => member.role === "advisor" && member.active,
        );
        return advisor ? { name: advisor.name } : null;
      },
      async getDefaultTermId() {
        return getCurrentTerm(demoSeed.terms, new Date())?.id ?? null;
      },
      async getFeaturedCandidates() {
        const events = demoSeed.events
          .filter((event) => event.deletedAt === null)
          .map(toPublicEvent);
        return demoFeaturedCandidates(events);
      },
    }
  : {
      getTerms: getCachedTerms,
      getFestivals: getCachedFestivals,
      getFestival: getCachedFestival,
      getEvents: (opts) => getCachedEvents(opts?.festivalId ?? null),
      getEvent: getCachedEvent,
      getPublishedTeamSet: getCachedPublishedTeamSet,
      getPublishedResult: getCachedPublishedResult,
      getApprovedAlumni: getCachedApprovedAlumni,
      getCommunityMemberCount: getCachedCommunityMemberCount,
      getSeatSnapshot: getCachedSeatSnapshot,
      getFacultyAdvisor: getCachedFacultyAdvisor,
      getDefaultTermId: getCachedDefaultTermId,
      getFeaturedCandidates: getCachedFeaturedCandidates,
    };
