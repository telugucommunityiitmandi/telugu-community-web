import "server-only";

import type { PublicReadsNext } from "@/lib/types";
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
} from "@/lib/cache";

export const publicReads: PublicReadsNext = {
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
