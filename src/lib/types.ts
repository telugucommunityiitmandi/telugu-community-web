/**
 * src/lib/types.ts
 * ---------------------------------------------------------------------------
 * Single source of truth for domain types. Phase 2 (Neon + Drizzle) must map
 * its tables onto these shapes, so keep them free of React / browser types.
 *
 * Conventions
 *  - All instants are stored as UTC ISO strings ("2027-01-14T04:30:00.000Z").
 *    IST is a DISPLAY concern only (see src/lib/time.ts).
 *  - Nullable fields are `T | null` (never `undefined`) so they survive JSON
 *    and database round-trips unchanged.
 *  - User-visible content is `LocalizedText` (English required, Telugu optional;
 *    UI falls back to English).
 *  - There is no type called `Event` here on purpose: it collides with the DOM
 *    `Event` type. Use `FestivalEvent`.
 */

/* ───────────────────────────── Primitives ───────────────────────────── */

/** UTC instant, ISO-8601 with "Z". */
export type ISODateTime = string;
/** IST calendar date "YYYY-MM-DD". Used where only a date may be stored (anonymous complaints). */
export type ISTDate = string;

export type Lang = 'en' | 'te';
export interface LocalizedText {
  en: string;
  te?: string;
}

export type Role = 'guest' | 'student' | 'admin' | 'advisor';
export type AcademicYear = 'Y1' | 'Y2' | 'Y3' | 'Y4' | 'PG';
export type SkillLevel = 1 | 2 | 3;

export interface Viewer {
  id: string | null; // null for guest
  role: Role;
  name: string;
  email: string | null;
  year: AcademicYear | null;
}

/** Who performed an action. Guests can never be actors. */
export interface ActorRef {
  id: string;
  name: string;
  role: Exclude<Role, 'guest'>;
}

/* ─────────────────────── Terms, festivals, events ────────────────────── */

export type TermKind = 'odd' | 'even';
export interface Term {
  id: string;
  label: string; // "Even Sem 2027"
  academicYear: string; // "2026-27"
  kind: TermKind;
  startsAt: ISODateTime;
  endsAt: ISODateTime;
}

export type WindowOverride = 'auto' | 'open' | 'closed';
/** Shared by registration and volunteer windows. */
export interface TimeWindow {
  opensAt: ISODateTime;
  closesAt: ISODateTime;
  override: WindowOverride;
}

export interface Festival {
  id: string;
  slug: string;
  /** Assigned MANUALLY. Never derive from dates (Sankranti can fall in the winter break). */
  termId: string;
  name: LocalizedText;
  tagline: LocalizedText | null;
  description: LocalizedText;
  startsAt: ISODateTime;
  endsAt: ISODateTime;
  /** External photo album. https only; render through safeHttpUrl(). */
  galleryUrl: string | null;
  volunteerWindow: TimeWindow;
  deletedAt: ISODateTime | null; // soft delete
  updatedAt: ISODateTime;
  updatedBy: ActorRef;
}

export type EventCategory = 'game' | 'competition' | 'puja' | 'food' | 'cultural' | 'workshop' | 'other';

export type ComputedStatus = 'upcoming' | 'live' | 'completed';
export type ManualStatus = 'cancelled' | 'delayed' | 'rescheduled';

/** What the UI renders. Derived by getEventDisplayStatus(); never stored. */
export interface EventDisplayStatus {
  computed: ComputedStatus;
  manual: ManualStatus | null;
  effectiveStartsAt: ISODateTime;
  effectiveEndsAt: ISODateTime;
  /** True when the notice banner should be shown. */
  showBanner: boolean;
}

export interface PaymentConfig {
  amountInr: number;
  payeeName: string; // FICTIONAL in the prototype
  payeeUpiId: string; // FICTIONAL in the prototype. Phase 2: revealed only to registrants.
  /** Unpaid (awaiting UTR) registrations stop holding a seat after this many hours. Computed at read time (no cron). */
  seatHoldHours: number;
}

export type RegistrationMode = 'none' | 'external' | 'individual' | 'core_teams' | 'self_teams';

interface RegistrationWindowed extends TimeWindow {
  /** individual/core_teams: seats = people. self_teams: seats = teams. null = unlimited. */
  maxCapacity: number | null;
}

export type RegistrationConfig =
  | { mode: 'none' }
  | { mode: 'external'; externalUrl: string }
  | (RegistrationWindowed & { mode: 'individual' })
  | (RegistrationWindowed & { mode: 'core_teams' })
  | (RegistrationWindowed & { mode: 'self_teams'; minTeamSize: number; maxTeamSize: number });

export interface FestivalEvent {
  id: string;
  festivalId: string;
  title: LocalizedText;
  description: LocalizedText;
  category: EventCategory;
  venue: LocalizedText;
  startsAt: ISODateTime;
  endsAt: ISODateTime;
  rules: LocalizedText | null;
  eligibility: LocalizedText | null;

  /** Cancelled is a hard override. Delayed/Rescheduled apply the override times below. */
  manualStatus: ManualStatus | null;
  statusNote: LocalizedText | null;
  overrideStartsAt: ISODateTime | null;
  overrideEndsAt: ISODateTime | null;

  registration: RegistrationConfig;
  /** null = free. Only meaningful for individual / core_teams / self_teams. */
  payment: PaymentConfig | null;

  deletedAt: ISODateTime | null;
  updatedAt: ISODateTime;
  updatedBy: ActorRef;
}

export type PublicPayment = { amountInr: number };

export type PublicFestivalEvent = Omit<FestivalEvent, "payment" | "updatedBy"> & {
  payment: PublicPayment | null;
  updatedByName: string;
};

export type PublicFestival = Omit<Festival, "updatedBy"> & {
  updatedByName: string;
};

export interface PublicTeam {
  name: string;
  members: Pick<TeamMember, "name" | "year">[];
}

export interface PublicTeamSet {
  eventId: string;
  teams: PublicTeam[];
  publishedAt: ISODateTime | null;
}

export type PublicEventResult = Omit<EventResult, "updatedBy"> & {
  updatedByName: string;
};

/* ──────────────────────── Registrations & payments ───────────────────── */

export type RegistrationStatus = 'active' | 'withdrawn';

export type PaymentStatus =
  | 'not_required'
  | 'awaiting_utr'
  | 'pending_verification'
  | 'verified'
  | 'rejected'
  | 'refund_pending'
  | 'refunded';

export interface RegistrationPayment {
  status: PaymentStatus;
  amountInr: number;
  /** Snapshot of the payee at registration time (the collector can rotate). */
  payeeUpiId: string;
  /** 12 digits. Unique per payeeUpiId among non-rejected payments. */
  utr: string | null;
  submittedAt: ISODateTime | null;
  verifiedAt: ISODateTime | null;
  verifiedBy: ActorRef | null;
}

/**
 * individual / core_teams: one Registration per person.
 * self_teams: one Registration per TEAM (the captain); members live in Team.members.
 */
export interface Registration {
  id: string;
  eventId: string;
  userId: string;
  userName: string;
  userEmail: string;
  year: AcademicYear;
  skill: SkillLevel | null; // core_teams only
  playerRole: string | null; // core_teams only, free text from a fixed list in the UI
  teamId: string | null; // self_teams: the team this registration represents
  status: RegistrationStatus;
  createdAt: ISODateTime;
  withdrawnAt: ISODateTime | null;
  withdrawnBy: ActorRef | null;
  payment: RegistrationPayment | null;
  checkedInAt: ISODateTime | null;
  checkedInBy: ActorRef | null;
}

/* ─────────────────────────────── Teams ───────────────────────────────── */

export interface TeamMember {
  userId: string;
  name: string;
  year: AcademicYear;
  skill: SkillLevel | null;
  joinedAt: ISODateTime;
}

export interface CoreTeamProfile {
  id: string;
  name: string;
  role: string;
  cohort: '1st Year' | '2nd Year' | '3rd Year' | '4th Year';
  bio: string;
  photoUrl?: string | null;
  contactUrl?: string | null;
  branch?: string | null;
}

export interface EventItem {
  id: string;
  title: string;
  summary: string;
  date: string;
  time: string;
  location: string;
  category: string;
  feeText: string;
  featured?: boolean;
  registrationUrl?: string;
}

export interface MomentItem {
  id: string;
  title: string;
  date: string;
  location: string;
  description: string;
  category: string;
  coverImageUrl?: string;
}

export interface SemesterCalendarItem {
  id: string;
  month: string;
  date: string;
  title: string;
  description: string;
}

export interface GuideSection {
  id: string;
  title: string;
  introduction: string;
  tips: string[];
}

export interface Team {
  id: string;
  eventId: string;
  name: string;
  kind: 'core' | 'self';
  captainUserId: string | null; // self teams only
  /** 6 chars from JOIN_CODE_ALPHABET. null for core teams. */
  joinCode: string | null;
  joinCodeLocked: boolean;
  members: TeamMember[];
}

export interface SeatSnapshot {
  taken: number;
  capacity: number | null;
  full: boolean;
}

export interface MyEventState {
  registration: Registration | null;
  team: Team | null;
  payee: {
    payeeName: string;
    payeeUpiId: string;
    amountInr: number;
    reference: string;
  } | null;
  seats: SeatSnapshot;
}

export interface TeamSet {
  eventId: string;
  teams: Team[];
  /** Seed used by the snake draft; stored so the draw is reproducible and defensible. */
  seed: number | null;
  generatedAt: ISODateTime | null;
  generatedBy: ActorRef | null;
  published: boolean;
  publishedAt: ISODateTime | null;
}

export interface TeamBalanceRow {
  teamId: string;
  teamName: string;
  yearCounts: Record<AcademicYear, number>;
  skillSum: number;
}

/* ─────────────────────────────── Results ─────────────────────────────── */

export interface Placement {
  rank: number;
  label: string; // team or person name
  score: string | null;
}

export interface EventResult {
  eventId: string;
  published: boolean;
  placements: Placement[];
  summary: LocalizedText | null;
  updatedAt: ISODateTime;
  updatedBy: ActorRef;
}

/* ───────────────────── Volunteers, community, alumni ─────────────────── */

export type VolunteerArea = 'decoration' | 'food' | 'games' | 'registration_desk' | 'any';

export interface VolunteerSignup {
  id: string;
  festivalId: string;
  userId: string;
  userName: string;
  userEmail: string;
  area: VolunteerArea; // no phone number, ever
  createdAt: ISODateTime;
  withdrawnAt: ISODateTime | null;
}

export interface CommunityMember {
  userId: string;
  joinedAt: ISODateTime;
  leftAt: ISODateTime | null;
}

export type AlumniTag = 'internships' | 'ms_phd' | 'consulting' | 'core_bio_tech' | 'startups' | 'other';
export type AlumniStatus = 'pending' | 'approved' | 'rejected';

export interface AlumniProfile {
  id: string;
  name: string; // FICTIONAL in the prototype
  batch: string; // "2019"
  org: string;
  linkedinUrl: string | null; // validate with isLinkedInProfileUrl()
  canHelpWith: AlumniTag[];
  status: AlumniStatus; // only 'approved' is ever shown publicly
  submittedAt: ISODateTime;
  consentGivenAt: ISODateTime;
}

export type PublicAlumniProfile = Pick<
  AlumniProfile,
  "id" | "name" | "batch" | "org" | "linkedinUrl" | "canHelpWith"
>;

/* ───────────────────────────── Complaints ────────────────────────────── */

export type ComplaintTarget = 'event_or_festival' | 'volunteers_or_logistics' | 'general' | 'core_member';
export type ComplaintStatus = 'new' | 'reviewing' | 'resolved' | 'dismissed';
/** MUST be 'advisor_only' when target === 'core_member' (set by the action, never by the UI). */
export type ComplaintRoute = 'core_admins' | 'advisor_only';

interface ComplaintBase {
  id: string;
  target: ComplaintTarget;
  /** 20–3000 grapheme clusters. NEVER copied into audit entries, CSVs, emails or WhatsApp. */
  body: string;
  status: ComplaintStatus;
  route: ComplaintRoute;
  readAt: ISODateTime | null;
  readBy: ActorRef | null;
  /** SHA-256 of the one-time case code shown to the submitter. */
  caseCodeHash: string | null;
}

export interface ConfidentialComplaint extends ComplaintBase {
  channel: 'confidential';
  createdAt: ISODateTime;
  submittedBy: { userId: string; name: string; email: string };
}

/** Anonymous complaints have NO identity fields and only a date-level timestamp. */
export interface AnonymousComplaint extends ComplaintBase {
  channel: 'anonymous';
  createdDate: ISTDate;
}

export type Complaint = ConfidentialComplaint | AnonymousComplaint;

/* ────────────────────────── Committee & audit log ────────────────────── */

export interface CommitteeMember {
  id: string;
  name: string;
  email: string; // FICTIONAL in the prototype
  role: 'admin' | 'advisor';
  active: boolean;
  addedAt: ISODateTime;
  addedBy: ActorRef | null;
}

export type AuditEntity =
  | 'festival'
  | 'event'
  | 'registration'
  | 'team'
  | 'result'
  | 'volunteer'
  | 'complaint'
  | 'committee'
  | 'alumni'
  | 'export';

export type AuditAction =
  | 'create'
  | 'update'
  | 'soft_delete'
  | 'restore'
  | 'generate'
  | 'publish'
  | 'unpublish'
  | 'export';

/**
 * Append-only. Only admin/advisor actions are logged (student self-service
 * actions are visible as their own timestamped records instead).
 * oldValue/newValue are short strings (truncate at 200 chars). For complaints,
 * log status/route/readAt changes ONLY, never the body or submitter.
 */
export interface AuditEntry {
  id: string;
  at: ISODateTime;
  actor: ActorRef;
  entity: AuditEntity;
  entityId: string;
  entityLabel: string | null;
  action: AuditAction;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
}

/* ───────────────── Action plumbing (mirrors future server actions) ───── */

export interface ActionContext {
  viewer: Viewer;
  now: ISODateTime;
}

export type AuditEntryDraft = Omit<AuditEntry, 'id' | 'at' | 'actor'>;

export type PermissionAction =
  | 'view_public'
  | 'view_events'
  | 'view_registrations'
  | 'view_complaints'
  | 'view_teams'
  | 'view_results'
  | 'view_volunteers'
  | 'view_alumni'
  | 'view_committee'
  | 'view_audit'
  | 'anonymous_complaint'
  | 'alumni_opt_in'
  | 'external_registration'
  | 'register'
  | 'withdraw_own'
  | 'volunteer'
  | 'join_community'
  | 'confidential_complaint'
  | 'manage_festivals'
  | 'manage_events'
  | 'manage_registration_windows'
  | 'manage_event_status'
  | 'verify_payments'
  | 'door_checkin'
  | 'export_csv'
  | 'manage_teams'
  | 'draft_teams'
  | 'publish_teams'
  | 'manage_results'
  | 'manage_volunteers'
  | 'approve_alumni'
  | 'manage_complaints'
  | 'manage_committee';

export interface PermissionResource {
  route?: ComplaintRoute;
}

export interface SetManualStatusInput {
  eventId: string;
  status: ManualStatus | null;
  statusNote?: LocalizedText | null;
  overrideStartsAt?: ISODateTime | null;
  overrideEndsAt?: ISODateTime | null;
}

export type ActionErrorCode =
  | 'forbidden'
  | 'validation'
  | 'closed'
  | 'full'
  | 'duplicate'
  | 'not_found'
  | 'conflict'
  | 'unauthenticated'
  | 'verification_failed'
  | 'unavailable';

export type ActionResult<T> = { ok: true; data: T } | { ok: false; code: ActionErrorCode; message: string };

/* ─────────────────────────── Demo store shape ────────────────────────── */

/** Bump when this shape changes; the demo store resets itself on mismatch. */
export interface DemoState {
  schemaVersion: number;
  viewer: Viewer;
  demoStudents: Viewer[];
  terms: Term[];
  festivals: Festival[];
  events: FestivalEvent[];
  registrations: Registration[];
  teamSets: TeamSet[];
  results: EventResult[];
  volunteers: VolunteerSignup[];
  communityMembers: CommunityMember[];
  alumni: AlumniProfile[];
  complaints: Complaint[];
  committee: CommitteeMember[];
  audit: AuditEntry[];
}

/* ───────────────────── The Phase 2 swap seam (read side) ─────────────── */

export interface PublicCatalog {
  terms: Term[];
  festivals: PublicFestival[];
  events: PublicFestivalEvent[];
}

/** Public reads: safe for server components and client component props. */
export interface PublicReadsNext {
  getTerms(): Promise<Term[]>;
  getFestivals(opts?: { includeDeleted?: boolean }): Promise<PublicFestival[]>;
  getFestival(id: string): Promise<PublicFestival | null>;
  getEvents(opts?: { festivalId?: string; includeDeleted?: boolean }): Promise<PublicFestivalEvent[]>;
  getEvent(id: string): Promise<PublicFestivalEvent | null>;
  getPublishedTeamSet(eventId: string): Promise<PublicTeamSet | null>;
  getPublishedResult(eventId: string): Promise<PublicEventResult | null>;
  getApprovedAlumni(): Promise<PublicAlumniProfile[]>;
  getCommunityMemberCount(): Promise<number>;
  getSeatSnapshot(eventId: string): Promise<SeatSnapshot>;
  getFacultyAdvisor(): Promise<{ name: string } | null>;
  getDefaultTermId(): Promise<string | null>;
  getFeaturedCandidates(): Promise<PublicFestivalEvent[]>;
}

/** Viewer-scoped reads: authorization is enforced INSIDE these functions, never in components. */
export interface ViewerScopedReads {
  listRegistrationsFor(viewer: Viewer, eventId: string): Promise<Registration[]>;
  listComplaintsFor(viewer: Viewer): Promise<Complaint[]>;
  countUnreadComplaintsFor(viewer: Viewer): Promise<number>;
  listAuditFor(viewer: Viewer): Promise<AuditEntry[]>;
}
