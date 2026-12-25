import "server-only";
import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import {
  alumniProfiles, auditLog, committeeMembers, communityMembers, events, festivals, registrations,
  resultPlacements, results, teamMembers, teamSets, teams, terms, volunteerSignups,
} from "@/db/schema";
import { listComplaints, type StaffRole } from "@/server/repos/complaintsRepo";
import type {
  ActorRef, DemoState, FestivalEvent, LocalizedText, Registration, RegistrationConfig, SkillLevel, TeamSet,
} from "@/lib/types";

/** Complaint visibility follows the viewer role (see complaintsRepo). */
export type AdminSnapshot = Pick<
  DemoState,
  "terms" | "festivals" | "events" | "registrations" | "teamSets" | "results" | "volunteers" |
  "communityMembers" | "alumni" | "complaints" | "committee" | "audit"
>;

const iso = (d: Date): string => d.toISOString();
const isoOrNull = (d: Date | null): string | null => (d ? d.toISOString() : null);
const text = (en: string, te: string | null): LocalizedText => (te ? { en, te } : { en });
const textOrNull = (en: string | null, te: string | null): LocalizedText | null => (en ? text(en, te) : null);
const skillLevel = (v: number | null): SkillLevel | null => (v === 1 || v === 2 || v === 3 ? v : null);

function actor(id: string | null, name: string | null, role: ActorRef["role"] | null = "admin"): ActorRef | null {
  return id && name ? { id, name, role: role ?? "admin" } : null;
}

function registrationConfig(e: typeof events.$inferSelect): RegistrationConfig {
  const window = {
    opensAt: e.regOpensAt ? iso(e.regOpensAt) : "",
    closesAt: e.regClosesAt ? iso(e.regClosesAt) : "",
    override: e.regOverride,
    maxCapacity: e.maxCapacity,
  };
  switch (e.registrationMode) {
    case "none":
      return { mode: "none" };
    case "external":
      return { mode: "external", externalUrl: e.externalUrl ?? "" };
    case "individual":
      return { mode: "individual", ...window };
    case "core_teams":
      return { mode: "core_teams", ...window };
    case "self_teams":
      return { mode: "self_teams", ...window, minTeamSize: e.minTeamSize ?? 1, maxTeamSize: e.maxTeamSize ?? 1 };
  }
}

function toEvent(e: typeof events.$inferSelect): FestivalEvent {
  return {
    id: e.id,
    festivalId: e.festivalId,
    title: text(e.titleEn, e.titleTe),
    description: text(e.descriptionEn, e.descriptionTe),
    category: e.category,
    venue: text(e.venueEn, e.venueTe),
    startsAt: iso(e.startsAt),
    endsAt: iso(e.endsAt),
    rules: textOrNull(e.rulesEn, e.rulesTe),
    eligibility: textOrNull(e.eligibilityEn, e.eligibilityTe),
    manualStatus: e.manualStatus,
    statusNote: textOrNull(e.statusNoteEn, e.statusNoteTe),
    overrideStartsAt: isoOrNull(e.overrideStartsAt),
    overrideEndsAt: isoOrNull(e.overrideEndsAt),
    registration: registrationConfig(e),
    payment:
      e.paymentAmountInr === null
        ? null
        : { amountInr: e.paymentAmountInr, payeeName: e.payeeName ?? "", payeeUpiId: e.payeeUpiId ?? "", seatHoldHours: e.seatHoldHours },
    deletedAt: isoOrNull(e.deletedAt),
    updatedAt: iso(e.updatedAt),
    updatedBy: { id: e.updatedById, name: e.updatedByName, role: e.updatedByRole },
  };
}

function toRegistration(r: typeof registrations.$inferSelect): Registration {
  return {
    id: r.id, eventId: r.eventId, userId: r.userId, userName: r.userName, userEmail: r.userEmail,
    year: r.year, skill: skillLevel(r.skill), playerRole: r.playerRole, teamId: r.teamId, status: r.status,
    createdAt: iso(r.createdAt), withdrawnAt: isoOrNull(r.withdrawnAt),
    withdrawnBy: actor(r.withdrawnById, r.withdrawnByName, r.withdrawnByRole),
    payment:
      r.paymentStatus === "not_required"
        ? null
        : {
            status: r.paymentStatus, amountInr: r.paymentAmountInr ?? 0, payeeUpiId: r.payeeUpiId ?? "", utr: r.utr,
            submittedAt: isoOrNull(r.paymentSubmittedAt), verifiedAt: isoOrNull(r.paymentVerifiedAt),
            verifiedBy: actor(r.paymentVerifiedById, r.paymentVerifiedByName, r.paymentVerifiedByRole),
          },
    checkedInAt: isoOrNull(r.checkedInAt),
    checkedInBy: actor(r.checkedInById, r.checkedInByName, r.checkedInByRole),
  };
}

export async function loadAdminSnapshot(role: StaffRole): Promise<AdminSnapshot> {
  const complaintList = await listComplaints(role);
  const [t, f, e, r, tm, members, sets, res, placements, vol, comm, alum, people, log] = await Promise.all([
    db.select().from(terms).orderBy(asc(terms.startsAt)),
    db.select().from(festivals).orderBy(asc(festivals.startsAt)),
    db.select().from(events).orderBy(asc(events.startsAt)),
    db.select().from(registrations).orderBy(asc(registrations.createdAt)),
    db.select().from(teams).orderBy(asc(teams.createdAt), asc(teams.name)),
    db.select().from(teamMembers).orderBy(asc(teamMembers.joinedAt)),
    db.select().from(teamSets),
    db.select().from(results),
    db.select().from(resultPlacements).orderBy(asc(resultPlacements.rank)),
    db.select().from(volunteerSignups).orderBy(asc(volunteerSignups.createdAt)),
    db.select().from(communityMembers),
    db.select().from(alumniProfiles).orderBy(desc(alumniProfiles.submittedAt)),
    db.select().from(committeeMembers).orderBy(asc(committeeMembers.addedAt)),
    db.select().from(auditLog).orderBy(desc(auditLog.id)).limit(300),
  ]);

  const teamSetList: TeamSet[] = [...new Set([...tm.map((x) => x.eventId), ...sets.map((x) => x.eventId)])].map((eventId) => {
    const meta = sets.find((s) => s.eventId === eventId);
    return {
      eventId,
      seed: meta?.seed ?? null,
      generatedAt: meta?.generatedAt ? iso(meta.generatedAt) : null,
      generatedBy: actor(meta?.generatedById ?? null, meta?.generatedByName ?? null),
      published: meta?.published ?? false,
      publishedAt: meta?.publishedAt ? iso(meta.publishedAt) : null,
      teams: tm
        .filter((team) => team.eventId === eventId)
        .map((team) => ({
          id: team.id, eventId, name: team.name, kind: team.kind, captainUserId: team.captainUserId,
          joinCode: team.joinCode, joinCodeLocked: team.joinCodeLocked,
          members: members
            .filter((m) => m.teamId === team.id && m.removedAt === null)
            .map((m) => ({ userId: m.userId, name: m.name, year: m.year, skill: skillLevel(m.skill), joinedAt: iso(m.joinedAt) })),
        }))
        .filter((team) => team.kind === "core" || team.members.length > 0),
    };
  });

  return {
    terms: t.map((x) => ({ id: x.id, label: x.label, academicYear: x.academicYear, kind: x.kind, startsAt: iso(x.startsAt), endsAt: iso(x.endsAt) })),
    festivals: f.map((x) => ({
      id: x.id, slug: x.slug, termId: x.termId, name: text(x.nameEn, x.nameTe), tagline: textOrNull(x.taglineEn, x.taglineTe),
      description: text(x.descriptionEn, x.descriptionTe), startsAt: iso(x.startsAt), endsAt: iso(x.endsAt), galleryUrl: x.galleryUrl,
      volunteerWindow: { opensAt: iso(x.volunteerOpensAt), closesAt: iso(x.volunteerClosesAt), override: x.volunteerOverride },
      deletedAt: isoOrNull(x.deletedAt), updatedAt: iso(x.updatedAt),
      updatedBy: { id: x.updatedById, name: x.updatedByName, role: x.updatedByRole },
    })),
    events: e.map(toEvent),
    registrations: r.map(toRegistration),
    teamSets: teamSetList,
    results: res.map((x) => ({
      eventId: x.eventId, published: x.published, summary: textOrNull(x.summaryEn, x.summaryTe),
      placements: placements.filter((p) => p.eventId === x.eventId).map((p) => ({ rank: p.rank, label: p.label, score: p.score })),
      updatedAt: iso(x.updatedAt), updatedBy: { id: x.updatedById, name: x.updatedByName, role: x.updatedByRole },
    })),
    volunteers: vol.map((x) => ({
      id: x.id, festivalId: x.festivalId, userId: x.userId, userName: x.userName, userEmail: x.userEmail, area: x.area,
      createdAt: iso(x.createdAt), withdrawnAt: isoOrNull(x.withdrawnAt),
    })),
    communityMembers: comm.map((x) => ({ userId: x.userId, joinedAt: iso(x.joinedAt), leftAt: isoOrNull(x.leftAt) })),
    alumni: alum.map((x) => ({
      id: x.id, name: x.name, batch: x.batch, org: x.org, linkedinUrl: x.linkedinUrl, canHelpWith: x.canHelpWith,
      status: x.status, submittedAt: iso(x.submittedAt), consentGivenAt: iso(x.consentGivenAt),
    })),
    complaints: complaintList,
    committee: people.map((x) => ({
      id: x.id, name: x.name, email: x.email, role: x.role, active: x.active, addedAt: iso(x.addedAt),
      addedBy: actor(x.addedById, x.addedByName),
    })),
    audit: log.map((x) => ({
      id: String(x.id), at: iso(x.at), actor: { id: x.actorId, name: x.actorName, role: x.actorRole }, entity: x.entity,
      entityId: x.entityId, entityLabel: x.entityLabel, action: x.action, field: x.field, oldValue: x.oldValue, newValue: x.newValue,
    })),
  };
}
