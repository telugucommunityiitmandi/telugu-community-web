import {
  coreTeam,
  demoSeed,
  freshersGuide,
  pastMoments,
  semesterCalendar,
  upcomingEvents,
} from "@/lib/mock-data";
import type {
  AlumniProfile,
  AuditEntry,
  Complaint,
  EventResult,
  Festival,
  FestivalEvent,
  PublicReads,
  Registration,
  TeamSet,
  Term,
  Viewer,
  ViewerScopedReads,
} from "@/lib/types";
import { can } from "@/lib/demo/permissions";
import { getDemoSnapshot, useDemoState, useHydrated } from "@/lib/demo/store";

export async function getUpcomingEvents() {
  return upcomingEvents;
}

export async function getPastMoments() {
  return pastMoments;
}

export async function getSemesterCalendar() {
  return semesterCalendar;
}

export async function getFreshersGuide() {
  return freshersGuide;
}

export async function getCoreTeam() {
  return coreTeam;
}

export const publicReads: PublicReads = {
  async getTerms(): Promise<Term[]> {
    return demoSeed.terms;
  },
  async getFestivals(opts): Promise<Festival[]> {
    return demoSeed.festivals.filter(
      (festival) => opts?.includeDeleted || festival.deletedAt === null,
    );
  },
  async getFestival(id): Promise<Festival | null> {
    return demoSeed.festivals.find(
      (festival) => festival.id === id && festival.deletedAt === null,
    ) ?? null;
  },
  async getEvents(opts): Promise<FestivalEvent[]> {
    return demoSeed.events.filter((event) =>
      (opts?.includeDeleted || event.deletedAt === null)
      && (!opts?.festivalId || event.festivalId === opts.festivalId),
    );
  },
  async getEvent(id): Promise<FestivalEvent | null> {
    return demoSeed.events.find(
      (event) => event.id === id && event.deletedAt === null,
    ) ?? null;
  },
  async getPublishedTeamSet(eventId): Promise<TeamSet | null> {
    return demoSeed.teamSets.find(
      (teamSet) => teamSet.eventId === eventId && teamSet.published,
    ) ?? null;
  },
  async getPublishedResult(eventId): Promise<EventResult | null> {
    return demoSeed.results.find(
      (result) => result.eventId === eventId && result.published,
    ) ?? null;
  },
  async getApprovedAlumni(): Promise<AlumniProfile[]> {
    return demoSeed.alumni.filter((profile) => profile.status === "approved");
  },
  async getCommunityMemberCount(): Promise<number> {
    return demoSeed.communityMembers.filter((member) => member.leftAt === null).length;
  },
};

export const viewerScopedReads: ViewerScopedReads = {
  async listRegistrationsFor(viewer: Viewer, eventId: string): Promise<Registration[]> {
    if (!can(viewer, "view_registrations")) return [];
    return getDemoSnapshot().registrations.filter((registration) => registration.eventId === eventId);
  },
  async listComplaintsFor(viewer: Viewer): Promise<Complaint[]> {
    if (viewer.role !== "admin" && viewer.role !== "advisor") return [];
    return getDemoSnapshot().complaints.filter((complaint) =>
      can(viewer, "view_complaints", { route: complaint.route }),
    );
  },
  async countUnreadComplaintsFor(viewer: Viewer): Promise<number> {
    return (await viewerScopedReads.listComplaintsFor(viewer)).filter(
      (complaint) => complaint.status === "new" && complaint.readAt === null,
    ).length;
  },
  async listAuditFor(viewer: Viewer): Promise<AuditEntry[]> {
    return can(viewer, "view_audit") ? getDemoSnapshot().audit : [];
  },
};

export function useLiveDemoData() {
  const state = useDemoState();
  const hydrated = useHydrated();
  return { state, hydrated };
}

export const getTerms: PublicReads["getTerms"] = () => publicReads.getTerms();
export const getFestivals: PublicReads["getFestivals"] = (opts) => publicReads.getFestivals(opts);
export const getFestival: PublicReads["getFestival"] = (id) => publicReads.getFestival(id);
export const getEvents: PublicReads["getEvents"] = (opts) => publicReads.getEvents(opts);
export const getEvent: PublicReads["getEvent"] = (id) => publicReads.getEvent(id);
export const getPublishedTeamSet: PublicReads["getPublishedTeamSet"] =
  (eventId) => publicReads.getPublishedTeamSet(eventId);
export const getPublishedResult: PublicReads["getPublishedResult"] =
  (eventId) => publicReads.getPublishedResult(eventId);
export const getApprovedAlumni: PublicReads["getApprovedAlumni"] =
  () => publicReads.getApprovedAlumni();
export const getCommunityMemberCount: PublicReads["getCommunityMemberCount"] =
  () => publicReads.getCommunityMemberCount();
export const listRegistrationsFor: ViewerScopedReads["listRegistrationsFor"] =
  (viewer, eventId) => viewerScopedReads.listRegistrationsFor(viewer, eventId);
export const listComplaintsFor: ViewerScopedReads["listComplaintsFor"] =
  (viewer) => viewerScopedReads.listComplaintsFor(viewer);
export const countUnreadComplaintsFor: ViewerScopedReads["countUnreadComplaintsFor"] =
  (viewer) => viewerScopedReads.countUnreadComplaintsFor(viewer);
export const listAuditFor: ViewerScopedReads["listAuditFor"] =
  (viewer) => viewerScopedReads.listAuditFor(viewer);
