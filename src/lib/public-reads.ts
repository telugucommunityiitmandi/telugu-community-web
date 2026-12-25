import "server-only";

import { demoSeed } from "@/lib/mock-data";
import type {
  PublicAlumniProfile,
  PublicReadsNext,
  SeatSnapshot,
} from "@/lib/types";
import {
  toPublicAlumniProfile,
  toPublicEvent,
  toPublicEventResult,
  toPublicFestival,
  toPublicTeamSet,
} from "@/lib/public";
import { isDemoMode } from "@/lib/demo-mode";
import {
  getApprovedAlumni as getCachedApprovedAlumni,
  getCommunityMemberCount as getCachedCommunityMemberCount,
  getDefaultTermId as getCachedDefaultTermId,
  getDefaultTermIdFromTerms as getCachedDefaultTermIdFromTerms,
  getEvent as getCachedEvent,
  getEvents as getCachedEvents,
  getFacultyAdvisor as getCachedFacultyAdvisor,
  getFeaturedCandidates as getCachedFeaturedCandidates,
  getFeaturedCandidatesFromEvents as getCachedFeaturedCandidatesFromEvents,
  getFestival as getCachedFestival,
  getFestivals as getCachedFestivals,
  getPublishedResult as getCachedPublishedResult,
  getPublishedTeamSet as getCachedPublishedTeamSet,
  getSeatSnapshot as getCachedSeatSnapshot,
  getTerms as getCachedTerms,
} from "@/lib/cache";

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
        const teamSet = demoSeed.teamSets.find(
          (teamSet) => teamSet.eventId === eventId && teamSet.published,
        );
        return teamSet ? toPublicTeamSet(teamSet) : null;
      },
      async getPublishedResult(eventId) {
        const result = demoSeed.results.find(
          (result) => result.eventId === eventId && result.published,
        );
        return result ? toPublicEventResult(result) : null;
      },
      async getApprovedAlumni(): Promise<PublicAlumniProfile[]> {
        return demoSeed.alumni
          .filter((profile) => profile.status === "approved")
          .map(toPublicAlumniProfile);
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
        return getCachedDefaultTermIdFromTerms(demoSeed.terms);
      },
      async getFeaturedCandidates() {
        const events = demoSeed.events
          .filter((event) => event.deletedAt === null)
          .map(toPublicEvent);
        return getCachedFeaturedCandidatesFromEvents(events);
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
