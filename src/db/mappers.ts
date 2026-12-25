import type {
  ActorRef,
  AlumniProfile,
  AuditEntry,
  CommitteeMember,
  EventResult,
  Festival,
  FestivalEvent,
  LocalizedText,
  PublicAlumniProfile,
  PublicEventResult,
  PublicTeamSet,
  PublicTeam,
  Registration,
  RegistrationConfig,
  RegistrationPayment,
  Team,
  TeamMember,
  TeamSet,
  Term,
  VolunteerSignup,
} from "@/lib/types";
import type {
  PublicFestival,
  PublicFestivalEvent,
} from "@/lib/public-types";
import {
  alumniProfiles,
  auditLog,
  committeeMembers,
  events,
  festivals,
  registrations,
  resultPlacements,
  results,
  teamMembers,
  teamSets,
  teams,
  terms,
  volunteerSignups,
} from "./schema";

type TermRow = typeof terms.$inferSelect;
type FestivalRow = typeof festivals.$inferSelect;
type EventRow = typeof events.$inferSelect;
type RegistrationRow = typeof registrations.$inferSelect;
type TeamRow = typeof teams.$inferSelect;
type TeamMemberRow = typeof teamMembers.$inferSelect;
type TeamSetRow = typeof teamSets.$inferSelect;
type ResultRow = typeof results.$inferSelect;
type PlacementRow = typeof resultPlacements.$inferSelect;
type VolunteerRow = typeof volunteerSignups.$inferSelect;
type AlumniRow = typeof alumniProfiles.$inferSelect;
type CommitteeRow = typeof committeeMembers.$inferSelect;
type AuditRow = typeof auditLog.$inferSelect;

export class DataIntegrityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataIntegrityError";
  }
}

export function iso(date: Date): string {
  if (!Number.isFinite(date.getTime())) {
    throw new DataIntegrityError("Database returned an invalid timestamp.");
  }
  return date.toISOString();
}

function nullableIso(date: Date | null): string | null {
  return date === null ? null : iso(date);
}

function localizedText(
  en: string | null,
  te: string | null,
  field: string,
): LocalizedText {
  if (en === null) {
    throw new DataIntegrityError(`${field} is missing its required English text.`);
  }
  return te === null ? { en } : { en, te };
}

function nullableLocalizedText(
  en: string | null,
  te: string | null,
  field: string,
): LocalizedText | null {
  if (en === null && te === null) return null;
  return localizedText(en, te, field);
}

function requiredActor(
  id: string | null,
  name: string | null,
  role: ActorRef["role"] | null,
  field: string,
): ActorRef {
  if (id === null || name === null || role === null) {
    throw new DataIntegrityError(`${field} is missing actor details.`);
  }
  return { id, name, role };
}

function requiredActorName(name: string | null, field: string): string {
  if (name === null) {
    throw new DataIntegrityError(`${field} is missing the actor name.`);
  }
  return name;
}

function optionalActor(
  id: string | null,
  name: string | null,
  role: ActorRef["role"] | null,
  field: string,
): ActorRef | null {
  if (id === null && name === null && role === null) return null;
  return requiredActor(id, name, role, field);
}

function skillLevel(value: number | null, field: string): 1 | 2 | 3 | null {
  if (value === null) return null;
  if (value === 1 || value === 2 || value === 3) return value;
  throw new DataIntegrityError(`${field} has an invalid skill level.`);
}

function requiredWindow(
  row: EventRow,
): Pick<Extract<RegistrationConfig, { mode: "individual" }>, "opensAt" | "closesAt" | "override"> {
  if (row.regOpensAt === null || row.regClosesAt === null) {
    throw new DataIntegrityError(`Event ${row.id} is missing its registration window.`);
  }
  return {
    opensAt: iso(row.regOpensAt),
    closesAt: iso(row.regClosesAt),
    override: row.regOverride,
  };
}

function registrationConfig(row: EventRow): RegistrationConfig {
  switch (row.registrationMode) {
    case "none":
      return { mode: "none" };
    case "external":
      if (row.externalUrl === null) {
        throw new DataIntegrityError(`Event ${row.id} is missing its external registration URL.`);
      }
      return { mode: "external", externalUrl: row.externalUrl };
    case "individual":
      return {
        mode: "individual",
        ...requiredWindow(row),
        maxCapacity: row.maxCapacity,
      };
    case "core_teams":
      return {
        mode: "core_teams",
        ...requiredWindow(row),
        maxCapacity: row.maxCapacity,
      };
    case "self_teams":
      if (row.minTeamSize === null || row.maxTeamSize === null) {
        throw new DataIntegrityError(`Event ${row.id} is missing its self-team size limits.`);
      }
      return {
        mode: "self_teams",
        ...requiredWindow(row),
        maxCapacity: row.maxCapacity,
        minTeamSize: row.minTeamSize,
        maxTeamSize: row.maxTeamSize,
      };
    default: {
      const impossibleMode: never = row.registrationMode;
      throw new DataIntegrityError(`Event ${row.id} has unsupported mode ${impossibleMode}.`);
    }
  }
}

function paymentConfig(row: EventRow): FestivalEvent["payment"] {
  if (row.paymentAmountInr === null) {
    if (row.payeeName !== null || row.payeeUpiId !== null) {
      throw new DataIntegrityError(`Event ${row.id} has incomplete payment configuration.`);
    }
    return null;
  }
  if (row.payeeName === null || row.payeeUpiId === null || row.seatHoldHours <= 0) {
    throw new DataIntegrityError(`Event ${row.id} has incomplete payment configuration.`);
  }
  return {
    amountInr: row.paymentAmountInr,
    payeeName: row.payeeName,
    payeeUpiId: row.payeeUpiId,
    seatHoldHours: row.seatHoldHours,
  };
}

export function toAdminTerm(row: TermRow): Term {
  return {
    id: row.id,
    label: row.label,
    academicYear: row.academicYear,
    kind: row.kind,
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
  };
}

export function toAdminFestival(row: FestivalRow): Festival {
  return {
    id: row.id,
    slug: row.slug,
    termId: row.termId,
    name: localizedText(row.nameEn, row.nameTe, `Festival ${row.id} name`),
    tagline: nullableLocalizedText(row.taglineEn, row.taglineTe, `Festival ${row.id} tagline`),
    description: localizedText(row.descriptionEn, row.descriptionTe, `Festival ${row.id} description`),
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
    galleryUrl: row.galleryUrl,
    volunteerWindow: {
      opensAt: iso(row.volunteerOpensAt),
      closesAt: iso(row.volunteerClosesAt),
      override: row.volunteerOverride,
    },
    deletedAt: nullableIso(row.deletedAt),
    updatedAt: iso(row.updatedAt),
    updatedBy: requiredActor(row.updatedById, row.updatedByName, row.updatedByRole, `Festival ${row.id} updater`),
  };
}

export function toPublicFestival(row: FestivalRow): PublicFestival {
  return {
    id: row.id,
    slug: row.slug,
    termId: row.termId,
    name: localizedText(row.nameEn, row.nameTe, `Festival ${row.id} name`),
    tagline: nullableLocalizedText(row.taglineEn, row.taglineTe, `Festival ${row.id} tagline`),
    description: localizedText(row.descriptionEn, row.descriptionTe, `Festival ${row.id} description`),
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
    galleryUrl: row.galleryUrl,
    volunteerWindow: {
      opensAt: iso(row.volunteerOpensAt),
      closesAt: iso(row.volunteerClosesAt),
      override: row.volunteerOverride,
    },
    deletedAt: nullableIso(row.deletedAt),
    updatedAt: iso(row.updatedAt),
    updatedByName: requiredActorName(row.updatedByName, `Festival ${row.id} updater`),
  };
}

export function toAdminFestivalEvent(row: EventRow): FestivalEvent {
  return {
    id: row.id,
    festivalId: row.festivalId,
    title: localizedText(row.titleEn, row.titleTe, `Event ${row.id} title`),
    description: localizedText(row.descriptionEn, row.descriptionTe, `Event ${row.id} description`),
    category: row.category,
    venue: localizedText(row.venueEn, row.venueTe, `Event ${row.id} venue`),
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
    rules: nullableLocalizedText(row.rulesEn, row.rulesTe, `Event ${row.id} rules`),
    eligibility: nullableLocalizedText(row.eligibilityEn, row.eligibilityTe, `Event ${row.id} eligibility`),
    manualStatus: row.manualStatus,
    statusNote: nullableLocalizedText(row.statusNoteEn, row.statusNoteTe, `Event ${row.id} status note`),
    overrideStartsAt: nullableIso(row.overrideStartsAt),
    overrideEndsAt: nullableIso(row.overrideEndsAt),
    registration: registrationConfig(row),
    payment: paymentConfig(row),
    deletedAt: nullableIso(row.deletedAt),
    updatedAt: iso(row.updatedAt),
    updatedBy: requiredActor(row.updatedById, row.updatedByName, row.updatedByRole, `Event ${row.id} updater`),
  };
}

export function toPublicEvent(row: EventRow): PublicFestivalEvent {
  return {
    id: row.id,
    festivalId: row.festivalId,
    title: localizedText(row.titleEn, row.titleTe, `Event ${row.id} title`),
    description: localizedText(row.descriptionEn, row.descriptionTe, `Event ${row.id} description`),
    category: row.category,
    venue: localizedText(row.venueEn, row.venueTe, `Event ${row.id} venue`),
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
    rules: nullableLocalizedText(row.rulesEn, row.rulesTe, `Event ${row.id} rules`),
    eligibility: nullableLocalizedText(row.eligibilityEn, row.eligibilityTe, `Event ${row.id} eligibility`),
    manualStatus: row.manualStatus,
    statusNote: nullableLocalizedText(row.statusNoteEn, row.statusNoteTe, `Event ${row.id} status note`),
    overrideStartsAt: nullableIso(row.overrideStartsAt),
    overrideEndsAt: nullableIso(row.overrideEndsAt),
    registration: registrationConfig(row),
    payment: publicPaymentConfig(row),
    deletedAt: nullableIso(row.deletedAt),
    updatedAt: iso(row.updatedAt),
    updatedByName: requiredActorName(row.updatedByName, `Event ${row.id} updater`),
  };
}

function publicPaymentConfig(row: EventRow): PublicFestivalEvent["payment"] {
  if (row.paymentAmountInr === null) {
    if (row.payeeName !== null || row.payeeUpiId !== null) {
      throw new DataIntegrityError(`Event ${row.id} has incomplete payment configuration.`);
    }
    return null;
  }
  if (row.payeeName === null || row.payeeUpiId === null || row.seatHoldHours <= 0) {
    throw new DataIntegrityError(`Event ${row.id} has incomplete payment configuration.`);
  }
  return { amountInr: row.paymentAmountInr };
}

function registrationPayment(row: RegistrationRow): RegistrationPayment | null {
  if (row.paymentStatus === "not_required") {
    if (
      row.paymentAmountInr !== null ||
      row.payeeUpiId !== null ||
      row.utr !== null ||
      row.paymentSubmittedAt !== null ||
      row.paymentVerifiedAt !== null
    ) {
      throw new DataIntegrityError(`Registration ${row.id} has payment data marked not required.`);
    }
    return null;
  }
  if (row.paymentAmountInr === null || row.payeeUpiId === null) {
    throw new DataIntegrityError(`Registration ${row.id} is missing its payment snapshot.`);
  }
  return {
    status: row.paymentStatus,
    amountInr: row.paymentAmountInr,
    payeeUpiId: row.payeeUpiId,
    utr: row.utr,
    submittedAt: nullableIso(row.paymentSubmittedAt),
    verifiedAt: nullableIso(row.paymentVerifiedAt),
    verifiedBy: optionalActor(
      row.paymentVerifiedById,
      row.paymentVerifiedByName,
      row.paymentVerifiedByRole,
      `Registration ${row.id} payment verifier`,
    ),
  };
}

export function toAdminRegistration(row: RegistrationRow): Registration {
  return {
    id: row.id,
    eventId: row.eventId,
    userId: row.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    year: row.year,
    skill: skillLevel(row.skill, `Registration ${row.id}`),
    playerRole: row.playerRole,
    teamId: row.teamId,
    status: row.status,
    createdAt: iso(row.createdAt),
    withdrawnAt: nullableIso(row.withdrawnAt),
    withdrawnBy: optionalActor(
      row.withdrawnById,
      row.withdrawnByName,
      row.withdrawnByRole,
      `Registration ${row.id} withdrawer`,
    ),
    payment: registrationPayment(row),
    checkedInAt: nullableIso(row.checkedInAt),
    checkedInBy: optionalActor(
      row.checkedInById,
      row.checkedInByName,
      row.checkedInByRole,
      `Registration ${row.id} check-in actor`,
    ),
  };
}

function toTeamMember(row: TeamMemberRow): TeamMember {
  return {
    userId: row.userId,
    name: row.name,
    year: row.year,
    skill: skillLevel(row.skill, `Team member ${row.id}`),
    joinedAt: iso(row.joinedAt),
  };
}

export function toAdminTeam(row: TeamRow, members: TeamMemberRow[]): Team {
  return {
    id: row.id,
    eventId: row.eventId,
    name: row.name,
    kind: row.kind,
    captainUserId: row.captainUserId,
    joinCode: row.joinCode,
    joinCodeLocked: row.joinCodeLocked,
    members: members.map(toTeamMember),
  };
}

export function toAdminTeamSet(
  row: TeamSetRow,
  eventTeams: Team[],
  generatedByRole: ActorRef["role"] | null,
): TeamSet {
  return {
    eventId: row.eventId,
    teams: eventTeams,
    seed: row.seed,
    generatedAt: nullableIso(row.generatedAt),
    generatedBy: optionalActor(
      row.generatedById,
      row.generatedByName,
      row.generatedById === null && row.generatedByName === null ? null : generatedByRole,
      `Team set ${row.eventId} generator`,
    ),
    published: row.published,
    publishedAt: nullableIso(row.publishedAt),
  };
}

export function toPublicTeamSet(
  row: TeamSetRow,
  eventTeams: PublicTeam[],
): PublicTeamSet {
  return {
    eventId: row.eventId,
    teams: eventTeams,
    publishedAt: nullableIso(row.publishedAt),
  };
}

function toPlacement(row: PlacementRow): EventResult["placements"][number] {
  return { rank: row.rank, label: row.label, score: row.score };
}

export function toAdminEventResult(row: ResultRow, placements: PlacementRow[]): EventResult {
  return {
    eventId: row.eventId,
    published: row.published,
    placements: placements.map(toPlacement),
    summary: nullableLocalizedText(row.summaryEn, row.summaryTe, `Result ${row.eventId} summary`),
    updatedAt: iso(row.updatedAt),
    updatedBy: requiredActor(row.updatedById, row.updatedByName, row.updatedByRole, `Result ${row.eventId} updater`),
  };
}

export function toPublicEventResult(
  row: ResultRow,
  placements: PlacementRow[],
): PublicEventResult {
  return {
    eventId: row.eventId,
    published: row.published,
    placements: placements.map(toPlacement),
    summary: nullableLocalizedText(
      row.summaryEn,
      row.summaryTe,
      `Result ${row.eventId} summary`,
    ),
    updatedAt: iso(row.updatedAt),
    updatedByName: requiredActorName(row.updatedByName, `Result ${row.eventId} updater`),
  };
}

export function toAdminVolunteerSignup(row: VolunteerRow): VolunteerSignup {
  return {
    id: row.id,
    festivalId: row.festivalId,
    userId: row.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    area: row.area,
    createdAt: iso(row.createdAt),
    withdrawnAt: nullableIso(row.withdrawnAt),
  };
}

export function toAdminAlumniProfile(row: AlumniRow): AlumniProfile {
  return {
    id: row.id,
    name: row.name,
    batch: row.batch,
    org: row.org,
    linkedinUrl: row.linkedinUrl,
    canHelpWith: row.canHelpWith,
    status: row.status,
    submittedAt: iso(row.submittedAt),
    consentGivenAt: iso(row.consentGivenAt),
  };
}

export function toPublicAlumniProfile(row: AlumniRow): PublicAlumniProfile {
  return {
    id: row.id,
    name: row.name,
    batch: row.batch,
    org: row.org,
    linkedinUrl: row.linkedinUrl,
    canHelpWith: row.canHelpWith,
  };
}

export function toAdminCommitteeMember(
  row: CommitteeRow,
  addedByRole: ActorRef["role"] | null,
): CommitteeMember {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    active: row.active,
    addedAt: iso(row.addedAt),
    addedBy: optionalActor(
      row.addedById,
      row.addedByName,
      row.addedById === null && row.addedByName === null ? null : addedByRole,
      `Committee member ${row.id} creator`,
    ),
  };
}

export function toAdminAuditEntry(row: AuditRow): AuditEntry {
  return {
    id: String(row.id),
    at: iso(row.at),
    actor: { id: row.actorId, name: row.actorName, role: row.actorRole },
    entity: row.entity,
    entityId: row.entityId,
    entityLabel: row.entityLabel,
    action: row.action,
    field: row.field,
    oldValue: row.oldValue,
    newValue: row.newValue,
  };
}
