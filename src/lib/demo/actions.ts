import type {
  AcademicYear,
  AlumniProfile,
  AlumniTag,
  ActionContext,
  ActionResult,
  AnonymousComplaint,
  AuditEntryDraft,
  ComplaintStatus,
  ComplaintTarget,
  CommunityMember,
  ConfidentialComplaint,
  DemoState,
  EventResult,
  Festival,
  FestivalEvent,
  Placement,
  Registration,
  SetManualStatusInput,
  SkillLevel,
  Team,
  TeamMember,
  TeamSet,
  TimeWindow,
  VolunteerArea,
  VolunteerSignup,
  Viewer,
} from '@/lib/types';
import { commit } from '@/lib/demo/audit';
import { can } from '@/lib/demo/permissions';
import { getDemoSnapshot, setDemoViewer } from '@/lib/demo/store';
import { generateJoinCode } from '@/lib/join-code';
import { isEventRegistrationOpen, isWindowOpen } from '@/lib/time';
import { isFull } from '@/lib/seats';
import { draftTeams } from '@/lib/teams';
import { graphemeLength } from '@/lib/grapheme';
import { isLinkedInProfileUrl, safeHttpUrl } from '@/lib/safe-url';

function failure<T>(code: 'forbidden' | 'validation' | 'closed' | 'full' | 'duplicate' | 'not_found' | 'conflict', message: string): ActionResult<T> {
  return { ok: false, code, message };
}

function actionId(prefix: string): string {
  return `${prefix}-${globalThis.crypto.randomUUID()}`;
}

function memberFor(ctx: ActionContext): TeamMember | null {
  if (!ctx.viewer.id || !ctx.viewer.year || !can(ctx.viewer, 'register')) return null;
  return {
    userId: ctx.viewer.id,
    name: ctx.viewer.name,
    year: ctx.viewer.year,
    skill: null,
    joinedAt: ctx.now,
  };
}

function hasActiveRegistration(eventId: string, userId: string): boolean {
  return getDemoSnapshot().registrations.some(
    (registration) => registration.eventId === eventId
      && registration.userId === userId
      && registration.status === 'active',
  );
}

function hasActiveTeamMembership(eventId: string, userId: string): boolean {
  const state = getDemoSnapshot();
  return state.teamSets
    .filter((teamSet) => teamSet.eventId === eventId)
    .some((teamSet) => teamSet.teams.some(
      (team) => team.members.some((member) => member.userId === userId),
    ));
}

function eventForRegistration(eventId: string): FestivalEvent | null {
  return getDemoSnapshot().events.find(
    (event) => event.id === eventId && event.deletedAt === null,
  ) ?? null;
}

function registrationPayment(event: FestivalEvent) {
  if (!event.payment) return null;
  return {
    status: 'awaiting_utr' as const,
    amountInr: event.payment.amountInr,
    payeeUpiId: event.payment.payeeUpiId,
    utr: null,
    submittedAt: null,
    verifiedAt: null,
    verifiedBy: null,
  };
}

function signedInActor(ctx: ActionContext) {
  if (!ctx.viewer.id || ctx.viewer.role === 'guest') return null;
  return { id: ctx.viewer.id, name: ctx.viewer.name, role: ctx.viewer.role };
}

function dateOnlyInIst(dateTime: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(dateTime));
  const part = (type: 'year' | 'month' | 'day') =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function normalizeCaseCode(code: string): string {
  return code.trim().replace(/[-\s]/g, '').toUpperCase();
}

async function hashCaseCode(code: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(normalizeCaseCode(code)),
  );
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function newCaseCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
  return hex.match(/.{1,4}/g)?.join('-') ?? hex;
}

export function registerIndividual(
  ctx: ActionContext,
  input: { eventId: string; year: AcademicYear; skill?: SkillLevel | null; playerRole?: string | null },
): ActionResult<Registration> {
  if (!can(ctx.viewer, 'register') || !ctx.viewer.id || !ctx.viewer.email) {
    return failure('forbidden', 'Sign in as a student to register.');
  }
  if (!['Y1', 'Y2', 'Y3', 'Y4', 'PG'].includes(input.year)) {
    return failure('validation', 'Choose a valid academic year.');
  }
  if (input.skill !== undefined && input.skill !== null && ![1, 2, 3].includes(input.skill)) {
    return failure('validation', 'Choose a skill level from 1 to 3.');
  }
  const event = eventForRegistration(input.eventId);
  if (!event) return failure('not_found', 'The event was not found.');
  if (event.registration.mode !== 'individual' && event.registration.mode !== 'core_teams') {
    return failure('validation', 'This event does not use individual registration.');
  }
  if (!isEventRegistrationOpen(event, ctx.now)) {
    return failure('closed', 'Registration is closed for this event.');
  }
  if (isFull(event, getDemoSnapshot().registrations, ctx.now)) {
    return failure('full', 'This event is full.');
  }
  const existing = getDemoSnapshot().registrations.find(
    (registration) => registration.eventId === event.id
      && registration.userId === ctx.viewer.id
      && registration.status === 'active',
  );
  if (existing) return failure('duplicate', 'You are already registered for this event.');
  if (event.registration.mode === 'core_teams' && input.skill == null) {
    return failure('validation', 'Choose your skill level.');
  }
  const roleOptions = ['Player', 'Captain', 'Substitute'];
  const playerRole = event.registration.mode === 'core_teams'
    ? input.playerRole ?? 'Player'
    : null;
  if (playerRole !== null && !roleOptions.includes(playerRole)) {
    return failure('validation', 'Choose a supported playing role.');
  }

  const registration: Registration = {
    id: actionId('demo-registration'),
    eventId: event.id,
    userId: ctx.viewer.id,
    userName: ctx.viewer.name,
    userEmail: ctx.viewer.email,
    year: input.year,
    skill: event.registration.mode === 'core_teams' ? input.skill ?? null : null,
    playerRole,
    teamId: null,
    status: 'active',
    createdAt: ctx.now,
    withdrawnAt: null,
    withdrawnBy: null,
    payment: registrationPayment(event),
    checkedInAt: null,
    checkedInBy: null,
  };
  commit(ctx, (state) => ({
    ...state,
    registrations: [...state.registrations, registration],
  }), []);
  return { ok: true, data: registration };
}

export function withdrawRegistration(
  ctx: ActionContext,
  input: { registrationId: string },
): ActionResult<Registration> {
  const state = getDemoSnapshot();
  const registration = state.registrations.find((item) => item.id === input.registrationId);
  if (!registration) return failure('not_found', 'The registration was not found.');
  const isOwner = registration.userId === ctx.viewer.id;
  const adminOverride = ctx.viewer.role === 'admin'
    && Boolean(ctx.viewer.id)
    && can(ctx.viewer, 'manage_events');
  if (!isOwner || !can(ctx.viewer, 'withdraw_own')) {
    if (!adminOverride) return failure('forbidden', 'You cannot withdraw this registration.');
  }
  const event = eventForRegistration(registration.eventId);
  if (!event) return failure('not_found', 'The event was not found.');
  if (event.registration.mode === 'self_teams') {
    return failure('validation', 'The captain must withdraw the team registration as a team.');
  }
  const windowOpen = isEventRegistrationOpen(event, ctx.now);
  if (!windowOpen && !adminOverride) {
    return failure('closed', 'Only an admin can change registrations after the window closes.');
  }
  if (registration.status !== 'active') {
    return failure('conflict', 'This registration is already withdrawn.');
  }
  const actor = signedInActor(ctx);
  const updated: Registration = {
    ...registration,
    status: 'withdrawn',
    withdrawnAt: ctx.now,
    withdrawnBy: actor,
    payment: registration.payment
      && ['pending_verification', 'verified'].includes(registration.payment.status)
      ? { ...registration.payment, status: 'refund_pending' }
      : registration.payment,
  };
  const audit: AuditEntryDraft[] = adminOverride && !windowOpen ? [{
    entity: 'registration',
    entityId: registration.id,
    entityLabel: event.title.en,
    action: 'update',
    field: 'status',
    oldValue: registration.status,
    newValue: 'withdrawn',
  }] : [];
  commit(ctx, (current) => ({
    ...current,
    registrations: current.registrations.map((item) => item.id === registration.id ? updated : item),
  }), audit);
  return { ok: true, data: updated };
}

export function createSelfTeam(
  ctx: ActionContext,
  input: { eventId: string; teamName: string },
): ActionResult<Team> {
  const captain = memberFor(ctx);
  if (!captain) return failure('forbidden', 'Sign in as a student to create a team.');
  const event = eventForRegistration(input.eventId);
  if (!event) return failure('not_found', 'The event was not found.');
  if (event.registration.mode !== 'self_teams') {
    return failure('validation', 'This event does not use self-formed teams.');
  }
  if (!isEventRegistrationOpen(event, ctx.now)) return failure('closed', 'Registration is closed.');
  if (isFull(event, getDemoSnapshot().registrations, ctx.now)) return failure('full', 'Team capacity is full.');
  const name = input.teamName.trim();
  if (name.length < 2 || name.length > 50) {
    return failure('validation', 'Team name must be between 2 and 50 characters.');
  }
  if (hasActiveRegistration(event.id, captain.userId) || hasActiveTeamMembership(event.id, captain.userId)) {
    return failure('duplicate', 'You are already registered or on a team for this event.');
  }
  const team: Team = {
    id: actionId('demo-team'),
    eventId: event.id,
    name,
    kind: 'self',
    captainUserId: captain.userId,
    joinCode: generateJoinCode(),
    joinCodeLocked: false,
    members: [captain],
  };
  const registration: Registration = {
    id: actionId('demo-registration'),
    eventId: event.id,
    userId: captain.userId,
    userName: ctx.viewer.name,
    userEmail: ctx.viewer.email ?? '',
    year: captain.year,
    skill: null,
    playerRole: null,
    teamId: team.id,
    status: 'active',
    createdAt: ctx.now,
    withdrawnAt: null,
    withdrawnBy: null,
    payment: registrationPayment(event),
    checkedInAt: null,
    checkedInBy: null,
  };
  commit(ctx, (state) => {
    const existing = state.teamSets.find((teamSet) => teamSet.eventId === event.id);
    const teamSets = existing
      ? state.teamSets.map((teamSet) => teamSet.eventId === event.id
        ? { ...teamSet, teams: [...teamSet.teams, team] }
        : teamSet)
      : [...state.teamSets, {
        eventId: event.id,
        teams: [team],
        seed: null,
        generatedAt: null,
        generatedBy: null,
        published: false,
        publishedAt: null,
      }];
    return { ...state, teamSets, registrations: [...state.registrations, registration] };
  }, []);
  return { ok: true, data: team };
}

export function joinTeamByCode(
  ctx: ActionContext,
  input: { eventId: string; joinCode: string },
): ActionResult<Team> {
  const member = memberFor(ctx);
  if (!member) return failure('forbidden', 'Sign in as a student to join a team.');
  const event = eventForRegistration(input.eventId);
  if (!event) return failure('not_found', 'The event was not found.');
  if (event.registration.mode !== 'self_teams') {
    return failure('validation', 'This event does not use self-formed teams.');
  }
  if (!isEventRegistrationOpen(event, ctx.now)) return failure('closed', 'Registration is closed.');
  if (hasActiveRegistration(event.id, member.userId) || hasActiveTeamMembership(event.id, member.userId)) {
    return failure('duplicate', 'You are already registered or on a team for this event.');
  }
  const current = getDemoSnapshot();
  const teamSet = current.teamSets.find((item) => item.eventId === event.id);
  const team = teamSet?.teams.find((item) => item.joinCode === input.joinCode.trim().toUpperCase());
  if (!team || team.joinCodeLocked) return failure('not_found', 'That join code is unavailable.');
  if (team.members.length >= event.registration.maxTeamSize) {
    return failure('full', 'This team has reached its maximum size.');
  }
  const updated = { ...team, members: [...team.members, member] };
  commit(ctx, (state) => ({
    ...state,
    teamSets: state.teamSets.map((set) => set.eventId !== event.id ? set : {
      ...set,
      teams: set.teams.map((item) => item.id === team.id ? updated : item),
    }),
  }), []);
  return { ok: true, data: updated };
}

export function leaveTeam(
  ctx: ActionContext,
  input: { eventId: string; teamId: string },
): ActionResult<Team> {
  if (!can(ctx.viewer, 'register') || !ctx.viewer.id) {
    return failure('forbidden', 'Sign in as a student to leave a team.');
  }
  const event = eventForRegistration(input.eventId);
  if (!event) return failure('not_found', 'The event was not found.');
  if (event.registration.mode !== 'self_teams') {
    return failure('validation', 'This event does not use self-formed teams.');
  }
  if (!isEventRegistrationOpen(event, ctx.now)) return failure('closed', 'The team window is closed.');
  const team = getDemoSnapshot().teamSets.find((set) => set.eventId === event.id)
    ?.teams.find((item) => item.id === input.teamId);
  if (!team || !team.members.some((member) => member.userId === ctx.viewer.id)) {
    return failure('not_found', 'You are not a member of this team.');
  }
  if (team.captainUserId === ctx.viewer.id) {
    return failure('validation', 'The captain must withdraw the team instead of leaving.');
  }
  const updated = { ...team, members: team.members.filter((member) => member.userId !== ctx.viewer.id) };
  commit(ctx, (state) => ({
    ...state,
    teamSets: state.teamSets.map((set) => set.eventId !== event.id ? set : {
      ...set,
      teams: set.teams.map((item) => item.id === team.id ? updated : item),
    }),
  }), []);
  return { ok: true, data: updated };
}

export function removeTeamMember(
  ctx: ActionContext,
  input: { eventId: string; teamId: string; memberUserId: string },
): ActionResult<Team> {
  if (!can(ctx.viewer, 'register') || !ctx.viewer.id) {
    return failure('forbidden', 'Sign in as a student to manage your team.');
  }
  const event = eventForRegistration(input.eventId);
  if (!event) return failure('not_found', 'The event was not found.');
  if (event.registration.mode !== 'self_teams') {
    return failure('validation', 'This event does not use self-formed teams.');
  }
  if (!isEventRegistrationOpen(event, ctx.now)) return failure('closed', 'The team window is closed.');
  const team = getDemoSnapshot().teamSets.find((set) => set.eventId === event.id)
    ?.teams.find((item) => item.id === input.teamId);
  if (!team || team.captainUserId !== ctx.viewer.id) {
    return failure('forbidden', 'Only the captain can remove a team member.');
  }
  if (input.memberUserId === ctx.viewer.id) {
    return failure('validation', 'The captain cannot remove themself; withdraw the team instead.');
  }
  if (!team.members.some((member) => member.userId === input.memberUserId)) {
    return failure('not_found', 'That member was not found on this team.');
  }
  const updated = { ...team, members: team.members.filter((member) => member.userId !== input.memberUserId) };
  commit(ctx, (state) => ({
    ...state,
    teamSets: state.teamSets.map((set) => set.eventId !== event.id ? set : {
      ...set,
      teams: set.teams.map((item) => item.id === team.id ? updated : item),
    }),
  }), []);
  return { ok: true, data: updated };
}

export function rotateJoinCode(
  ctx: ActionContext,
  input: { eventId: string; teamId: string },
): ActionResult<Team> {
  if (!can(ctx.viewer, 'register') || !ctx.viewer.id) {
    return failure('forbidden', 'Sign in as a student to manage your team.');
  }
  const event = eventForRegistration(input.eventId);
  if (!event || event.registration.mode !== 'self_teams') {
    return failure('not_found', 'The self-team event was not found.');
  }
  const team = getDemoSnapshot().teamSets.find((set) => set.eventId === input.eventId)
    ?.teams.find((item) => item.id === input.teamId);
  if (!team || team.captainUserId !== ctx.viewer.id) {
    return failure('forbidden', 'Only the captain can rotate the join code.');
  }
  if (team.joinCodeLocked) return failure('closed', 'Unlock the join code before rotating it.');
  const updated = { ...team, joinCode: generateJoinCode() };
  commit(ctx, (state) => ({
    ...state,
    teamSets: state.teamSets.map((set) => set.eventId !== input.eventId ? set : {
      ...set,
      teams: set.teams.map((item) => item.id === team.id ? updated : item),
    }),
  }), []);
  return { ok: true, data: updated };
}

export function lockJoinCode(
  ctx: ActionContext,
  input: { eventId: string; teamId: string },
): ActionResult<Team> {
  if (!can(ctx.viewer, 'register') || !ctx.viewer.id) {
    return failure('forbidden', 'Sign in as a student to manage your team.');
  }
  const event = eventForRegistration(input.eventId);
  if (!event || event.registration.mode !== 'self_teams') {
    return failure('not_found', 'The self-team event was not found.');
  }
  const team = getDemoSnapshot().teamSets.find((set) => set.eventId === input.eventId)
    ?.teams.find((item) => item.id === input.teamId);
  if (!team || team.captainUserId !== ctx.viewer.id) {
    return failure('forbidden', 'Only the captain can lock the join code.');
  }
  if (team.members.length < event.registration.minTeamSize) {
    return failure('validation', `Add at least ${event.registration.minTeamSize} members before locking the join code.`);
  }
  const updated = { ...team, joinCodeLocked: true };
  commit(ctx, (state) => ({
    ...state,
    teamSets: state.teamSets.map((set) => set.eventId !== input.eventId ? set : {
      ...set,
      teams: set.teams.map((item) => item.id === team.id ? updated : item),
    }),
  }), []);
  return { ok: true, data: updated };
}

export function withdrawTeam(
  ctx: ActionContext,
  input: { eventId: string; teamId: string },
): ActionResult<Registration> {
  if (!can(ctx.viewer, 'withdraw_own') || !ctx.viewer.id) {
    return failure('forbidden', 'Sign in as the team captain to withdraw.');
  }
  const event = eventForRegistration(input.eventId);
  if (!event) return failure('not_found', 'The event was not found.');
  if (event.registration.mode !== 'self_teams') {
    return failure('validation', 'This event does not use self-formed teams.');
  }
  if (!isEventRegistrationOpen(event, ctx.now)) return failure('closed', 'The team window is closed.');
  const state = getDemoSnapshot();
  const team = state.teamSets.find((set) => set.eventId === event.id)
    ?.teams.find((item) => item.id === input.teamId);
  if (!team || team.captainUserId !== ctx.viewer.id) {
    return failure('forbidden', 'Only the captain can withdraw this team.');
  }
  const registration = state.registrations.find(
    (item) => item.eventId === event.id && item.teamId === team.id && item.status === 'active',
  );
  if (!registration) return failure('not_found', 'The team registration was not found.');
  const updated: Registration = {
    ...registration,
    status: 'withdrawn',
    withdrawnAt: ctx.now,
    withdrawnBy: signedInActor(ctx),
    payment: registration.payment
      && ['pending_verification', 'verified'].includes(registration.payment.status)
      ? { ...registration.payment, status: 'refund_pending' }
      : registration.payment,
  };
  commit(ctx, (current) => ({
    ...current,
    registrations: current.registrations.map((item) => item.id === registration.id ? updated : item),
    teamSets: current.teamSets.map((set) => set.eventId !== event.id ? set : {
      ...set,
      teams: set.teams.filter((item) => item.id !== team.id),
    }),
  }), []);
  return { ok: true, data: updated };
}

export function submitUtr(
  ctx: ActionContext,
  input: { registrationId: string; utr: string },
): ActionResult<Registration> {
  if (!can(ctx.viewer, 'register') || !ctx.viewer.id) {
    return failure('forbidden', 'Sign in to submit a payment reference.');
  }
  if (!/^\d{12}$/.test(input.utr)) return failure('validation', 'Enter a 12-digit UTR.');
  const state = getDemoSnapshot();
  const registration = state.registrations.find(
    (item) => item.id === input.registrationId && item.userId === ctx.viewer.id && item.status === 'active',
  );
  if (!registration || !registration.payment) {
    return failure('not_found', 'Your paid registration was not found.');
  }
  if (registration.payment.status !== 'awaiting_utr' && registration.payment.status !== 'rejected') {
    return failure('conflict', 'A UTR cannot be submitted for this payment status.');
  }
  const duplicate = state.registrations.some((item) =>
    {
      const payment = item.payment;
      return item.id !== registration.id
        && payment !== null
        && payment.payeeUpiId === registration.payment?.payeeUpiId
        && payment.utr === input.utr
        && payment.status !== 'rejected';
    });
  if (duplicate) return failure('duplicate', 'This UTR is already used.');
  const updated: Registration = {
    ...registration,
    payment: {
      ...registration.payment,
      status: 'pending_verification',
      utr: input.utr,
      submittedAt: ctx.now,
    },
  };
  commit(ctx, (current) => ({
    ...current,
    registrations: current.registrations.map((item) => item.id === registration.id ? updated : item),
  }), []);
  return { ok: true, data: updated };
}

export function volunteerSignup(
  ctx: ActionContext,
  input: { festivalId: string; area?: VolunteerArea },
): ActionResult<VolunteerSignup> {
  if (!can(ctx.viewer, 'volunteer') || !ctx.viewer.id || !ctx.viewer.email) {
    return failure('forbidden', 'Sign in as a student to volunteer.');
  }
  const state = getDemoSnapshot();
  const festival = state.festivals.find(
    (item) => item.id === input.festivalId && item.deletedAt === null,
  );
  if (!festival) return failure('not_found', 'The festival was not found.');
  if (!isWindowOpen(festival.volunteerWindow, ctx.now)) {
    return failure('closed', 'The volunteer signup window is closed.');
  }
  const area = input.area ?? 'any';
  if (!['decoration', 'food', 'games', 'registration_desk', 'any'].includes(area)) {
    return failure('validation', 'Choose a valid preferred area.');
  }
  if (state.volunteers.some((item) => item.festivalId === festival.id
    && item.userId === ctx.viewer.id && item.withdrawnAt === null)) {
    return failure('duplicate', 'You are already signed up to volunteer.');
  }
  const volunteer: VolunteerSignup = {
    id: actionId('demo-volunteer'),
    festivalId: festival.id,
    userId: ctx.viewer.id,
    userName: ctx.viewer.name,
    userEmail: ctx.viewer.email,
    area,
    createdAt: ctx.now,
    withdrawnAt: null,
  };
  commit(ctx, (current) => ({ ...current, volunteers: [...current.volunteers, volunteer] }), []);
  return { ok: true, data: volunteer };
}

export function volunteerWithdraw(
  ctx: ActionContext,
  input: { festivalId: string },
): ActionResult<VolunteerSignup> {
  if (!can(ctx.viewer, 'volunteer') || !ctx.viewer.id) {
    return failure('forbidden', 'Sign in as a student to withdraw your volunteer signup.');
  }
  const state = getDemoSnapshot();
  const festival = state.festivals.find((item) => item.id === input.festivalId);
  if (!festival) return failure('not_found', 'The festival was not found.');
  if (!isWindowOpen(festival.volunteerWindow, ctx.now)) {
    return failure('closed', 'The volunteer window is closed.');
  }
  const existing = state.volunteers.find((item) => item.festivalId === festival.id
    && item.userId === ctx.viewer.id && item.withdrawnAt === null);
  if (!existing) return failure('not_found', 'Your volunteer signup was not found.');
  const updated = { ...existing, withdrawnAt: ctx.now };
  commit(ctx, (current) => ({
    ...current,
    volunteers: current.volunteers.map((item) => item.id === existing.id ? updated : item),
  }), []);
  return { ok: true, data: updated };
}

export function switchDemoViewer(
  ctx: ActionContext,
  input: Viewer,
): ActionResult<Viewer> {
  void ctx;
  const state = getDemoSnapshot();
  let selected: Viewer | undefined;

  if (input.role === 'guest' && input.id === null) {
    selected = { id: null, role: 'guest', name: 'Guest', email: null, year: null };
  } else if (input.role === 'student') {
    selected = state.demoStudents.find((student) => student.id === input.id);
  } else if (input.role === 'admin' || input.role === 'advisor') {
    const member = state.committee.find(
      (candidate) => candidate.id === input.id && candidate.role === input.role && candidate.active,
    );
    if (member) {
      selected = {
        id: member.id,
        role: member.role,
        name: member.name,
        email: member.email,
        year: null,
      };
    }
  }

  if (!selected) {
    return { ok: false, code: 'validation', message: 'Choose a seeded demo identity.' };
  }

  setDemoViewer(selected);
  return { ok: true, data: selected };
}

export function setManualStatus(
  ctx: ActionContext,
  input: SetManualStatusInput,
): ActionResult<FestivalEvent> {
  if (!can(ctx.viewer, 'manage_event_status') || !ctx.viewer.id) {
    return { ok: false, code: 'forbidden', message: 'You cannot change event status.' };
  }
  if (
    input.status !== null
    && input.status !== 'cancelled'
    && input.status !== 'delayed'
    && input.status !== 'rescheduled'
  ) {
    return { ok: false, code: 'validation', message: 'Choose a supported event status.' };
  }
  for (const date of [input.overrideStartsAt, input.overrideEndsAt]) {
    if (
      date !== undefined
      && date !== null
      && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(date)
        || !Number.isFinite(Date.parse(date)))
    ) {
      return { ok: false, code: 'validation', message: 'Schedule overrides must be valid dates.' };
    }
  }

  const event = getDemoSnapshot().events.find((item) => item.id === input.eventId);
  if (!event) {
    return { ok: false, code: 'not_found', message: 'The event was not found.' };
  }

  const statusNote = input.statusNote === undefined ? event.statusNote : input.statusNote;
  const overrideStartsAt = input.overrideStartsAt === undefined
    ? event.overrideStartsAt
    : input.overrideStartsAt;
  const overrideEndsAt = input.overrideEndsAt === undefined
    ? event.overrideEndsAt
    : input.overrideEndsAt;
  if (Date.parse(overrideStartsAt ?? event.startsAt) >= Date.parse(overrideEndsAt ?? event.endsAt)) {
    return { ok: false, code: 'validation', message: 'The event must end after it starts.' };
  }

  const updated: FestivalEvent = {
    ...event,
    manualStatus: input.status,
    statusNote,
    overrideStartsAt,
    overrideEndsAt,
    updatedAt: ctx.now,
    updatedBy: { id: ctx.viewer.id, name: ctx.viewer.name, role: 'admin' },
  };
  const auditEntries: AuditEntryDraft[] = [{
    entity: 'event',
    entityId: event.id,
    entityLabel: event.title.en,
    action: 'update',
    field: 'manualStatus',
    oldValue: event.manualStatus,
    newValue: input.status,
  }];
  const changedFields = [
    ['statusNote', event.statusNote, statusNote],
    ['overrideStartsAt', event.overrideStartsAt, overrideStartsAt],
    ['overrideEndsAt', event.overrideEndsAt, overrideEndsAt],
  ] as const;
  for (const [field, oldValue, newValue] of changedFields) {
    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      auditEntries.push({
        entity: 'event',
        entityId: event.id,
        entityLabel: event.title.en,
        action: 'update',
        field,
        oldValue: oldValue === null ? null : JSON.stringify(oldValue),
        newValue: newValue === null ? null : JSON.stringify(newValue),
      });
    }
  }
  const state = commit(
    ctx,
    (current) => ({
      ...current,
      events: current.events.map((item) => item.id === event.id ? updated : item),
    }),
    auditEntries,
  );
  const result = state.events.find((item) => item.id === event.id);
  if (!result) {
    return { ok: false, code: 'conflict', message: 'The event update could not be applied.' };
  }
  return { ok: true, data: result };
}

export function joinCommunity(ctx: ActionContext): ActionResult<CommunityMember> {
  if (!can(ctx.viewer, 'join_community') || !ctx.viewer.id) {
    return failure('forbidden', 'Sign in as a student to join the community.');
  }
  const existing = getDemoSnapshot().communityMembers.find(
    (member) => member.userId === ctx.viewer.id,
  );
  if (existing?.leftAt === null) {
    return failure('duplicate', 'You have already joined the community.');
  }
  const member: CommunityMember = existing
    ? { ...existing, joinedAt: ctx.now, leftAt: null }
    : { userId: ctx.viewer.id, joinedAt: ctx.now, leftAt: null };
  commit(ctx, (state) => ({
    ...state,
    communityMembers: existing
      ? state.communityMembers.map((item) => item.userId === member.userId ? member : item)
      : [...state.communityMembers, member],
  }), []);
  return { ok: true, data: member };
}

export function leaveCommunity(ctx: ActionContext): ActionResult<CommunityMember> {
  if (!can(ctx.viewer, 'join_community') || !ctx.viewer.id) {
    return failure('forbidden', 'Sign in as a student to leave the community.');
  }
  const existing = getDemoSnapshot().communityMembers.find(
    (member) => member.userId === ctx.viewer.id && member.leftAt === null,
  );
  if (!existing) return failure('not_found', 'You have not joined the community.');
  const member = { ...existing, leftAt: ctx.now };
  commit(ctx, (state) => ({
    ...state,
    communityMembers: state.communityMembers.map((item) => item.userId === member.userId ? member : item),
  }), []);
  return { ok: true, data: member };
}

export async function submitComplaint(
  ctx: ActionContext,
  input: { channel: 'confidential' | 'anonymous'; target: ComplaintTarget; body: string },
): Promise<ActionResult<{ caseCode: string }>> {
  if (input.channel === 'confidential') {
    if (
      !can(ctx.viewer, 'confidential_complaint')
      || !ctx.viewer.id
      || !ctx.viewer.email
    ) {
      return failure('forbidden', 'Sign in as a student to submit a confidential complaint.');
    }
  } else if (input.channel !== 'anonymous' || !can(ctx.viewer, 'anonymous_complaint')) {
    return failure('forbidden', 'Anonymous complaints are unavailable.');
  }

  if (typeof input.body !== 'string') {
    return failure('validation', 'Enter complaint text.');
  }
  if (!['event_or_festival', 'volunteers_or_logistics', 'general', 'core_member'].includes(input.target)) {
    return failure('validation', 'Choose a valid complaint target.');
  }
  const body = input.body.trim();
  const length = graphemeLength(body);
  if (length < 20 || length > 3000) {
    return failure('validation', 'Complaint text must be between 20 and 3000 grapheme clusters.');
  }

  let caseCode = newCaseCode();
  let caseCodeHash = await hashCaseCode(caseCode);
  while (getDemoSnapshot().complaints.some((complaint) => complaint.caseCodeHash === caseCodeHash)) {
    caseCode = newCaseCode();
    caseCodeHash = await hashCaseCode(caseCode);
  }

  const complaintBase = {
    id: actionId('demo-complaint'),
    target: input.target,
    body,
    status: 'new' as const,
    route: input.target === 'core_member' ? 'advisor_only' as const : 'core_admins' as const,
    readAt: null,
    readBy: null,
    caseCodeHash,
  };
  let complaint: ConfidentialComplaint | AnonymousComplaint;
  if (input.channel === 'confidential') {
    if (!ctx.viewer.id || !ctx.viewer.email) {
      return failure('forbidden', 'Sign in as a student to submit a confidential complaint.');
    }
    complaint = {
      ...complaintBase,
      channel: 'confidential',
      createdAt: ctx.now,
      submittedBy: {
        userId: ctx.viewer.id,
        name: ctx.viewer.name,
        email: ctx.viewer.email,
      },
    };
  } else {
    complaint = {
      ...complaintBase,
      channel: 'anonymous',
      createdDate: dateOnlyInIst(ctx.now),
    };
  }

  commit(ctx, (state) => ({
    ...state,
    complaints: [...state.complaints, complaint],
  }), []);
  return { ok: true, data: { caseCode } };
}

export async function checkComplaintCaseCode(
  _ctx: ActionContext,
  input: { caseCode: string },
): Promise<ActionResult<ComplaintStatus | null>> {
  if (typeof input.caseCode !== 'string') {
    return { ok: true, data: null };
  }
  const normalized = normalizeCaseCode(input.caseCode);
  if (!/^[0-9A-F]{16}$/.test(normalized)) {
    return { ok: true, data: null };
  }
  const hash = await hashCaseCode(normalized);
  const complaint = getDemoSnapshot().complaints.find((item) => item.caseCodeHash === hash);
  return { ok: true, data: complaint?.status ?? null };
}

export function submitAlumniProfile(
  ctx: ActionContext,
  input: {
    name: string;
    batch: string;
    org: string;
    linkedinUrl: string;
    canHelpWith: AlumniTag[];
    consent: boolean;
  },
): ActionResult<AlumniProfile> {
  if (!can(ctx.viewer, 'alumni_opt_in')) {
    return failure('forbidden', 'Alumni opt-in is unavailable.');
  }
  if (
    typeof input.name !== 'string'
    || typeof input.batch !== 'string'
    || typeof input.org !== 'string'
    || typeof input.linkedinUrl !== 'string'
    || !Array.isArray(input.canHelpWith)
  ) {
    return failure('validation', 'Complete the alumni profile fields.');
  }
  const name = input.name.trim();
  const batch = input.batch.trim();
  const org = input.org.trim();
  if (name.length < 2 || name.length > 80) {
    return failure('validation', 'Enter a name between 2 and 80 characters.');
  }
  if (!/^\d{4}$/.test(batch)) {
    return failure('validation', 'Enter a four-digit graduation batch.');
  }
  if (org.length < 2 || org.length > 100) {
    return failure('validation', 'Enter an organization between 2 and 100 characters.');
  }
  if (!input.consent) {
    return failure('validation', 'Public-display consent is required.');
  }
  const linkedinInput = input.linkedinUrl.trim();
  if (linkedinInput && !isLinkedInProfileUrl(linkedinInput)) {
    return failure('validation', 'Enter a valid LinkedIn profile URL.');
  }
  const tags = Array.from(new Set(input.canHelpWith));
  if (
    tags.length === 0
    || tags.some((tag) => !['internships', 'ms_phd', 'consulting', 'core_bio_tech', 'startups', 'other'].includes(tag))
  ) {
    return failure('validation', 'Choose at least one area where you can help.');
  }
  const profile: AlumniProfile = {
    id: actionId('demo-alumni'),
    name,
    batch,
    org,
    linkedinUrl: linkedinInput ? safeHttpUrl(linkedinInput) : null,
    canHelpWith: tags,
    status: 'pending',
    submittedAt: ctx.now,
    consentGivenAt: ctx.now,
  };
  commit(ctx, (state) => ({
    ...state,
    alumni: [...state.alumni, profile],
  }), []);
  return { ok: true, data: profile };
}

function isAdmin(ctx: ActionContext, action: Parameters<typeof can>[1]): boolean {
  return ctx.viewer.role === 'admin' && Boolean(ctx.viewer.id) && can(ctx.viewer, action);
}

function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)
    && Number.isFinite(Date.parse(value));
}

function validWindow(window: TimeWindow): boolean {
  return validDate(window.opensAt)
    && validDate(window.closesAt)
    && Date.parse(window.opensAt) < Date.parse(window.closesAt)
    && ['auto', 'open', 'closed'].includes(window.override);
}

function auditValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function adminAudit(
  entity: AuditEntryDraft['entity'],
  entityId: string,
  entityLabel: string | null,
  action: AuditEntryDraft['action'],
  field: string | null,
  oldValue: unknown,
  newValue: unknown,
): AuditEntryDraft {
  return {
    entity,
    entityId,
    entityLabel,
    action,
    field,
    oldValue: auditValue(oldValue),
    newValue: auditValue(newValue),
  };
}

function validFestival(input: Festival): string | null {
  if (!input.name.en.trim() || !input.description.en.trim()) {
    return 'Festival name and description in English are required.';
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
    return 'Use a lowercase, hyphen-separated festival slug.';
  }
  if (!getDemoSnapshot().terms.some((term) => term.id === input.termId)) {
    return 'Choose a valid term.';
  }
  if (!validDate(input.startsAt) || !validDate(input.endsAt) || Date.parse(input.startsAt) >= Date.parse(input.endsAt)) {
    return 'Festival end time must be after its valid start time.';
  }
  if (!validWindow(input.volunteerWindow)) return 'Volunteer window dates and override are invalid.';
  if (input.galleryUrl && !safeHttpUrl(input.galleryUrl)) return 'Gallery URL must use HTTPS.';
  return null;
}

function validEvent(input: FestivalEvent): string | null {
  if (!input.title.en.trim() || !input.description.en.trim() || !input.venue.en.trim()) {
    return 'Event title, description, and venue in English are required.';
  }
  if (!['game', 'competition', 'puja', 'food', 'cultural', 'workshop', 'other'].includes(input.category)) {
    return 'Choose a valid event category.';
  }
  if (input.manualStatus !== null && !['cancelled', 'delayed', 'rescheduled'].includes(input.manualStatus)) {
    return 'Choose a valid manual event status.';
  }
  if (!getDemoSnapshot().festivals.some((festival) => festival.id === input.festivalId && festival.deletedAt === null)) {
    return 'Choose an active festival.';
  }
  if (!validDate(input.startsAt) || !validDate(input.endsAt) || Date.parse(input.startsAt) >= Date.parse(input.endsAt)) {
    return 'Event end time must be after its valid start time.';
  }
  if (input.overrideStartsAt && !validDate(input.overrideStartsAt)) return 'Override start time is invalid.';
  if (input.overrideEndsAt && !validDate(input.overrideEndsAt)) return 'Override end time is invalid.';
  if (
    Date.parse(input.overrideStartsAt ?? input.startsAt)
    >= Date.parse(input.overrideEndsAt ?? input.endsAt)
  ) return 'Effective event end time must be after its start time.';
  if (!['none', 'external', 'individual', 'core_teams', 'self_teams'].includes(input.registration.mode)) {
    return 'Choose a valid registration mode.';
  }
  if (input.registration.mode === 'external') {
    if (!safeHttpUrl(input.registration.externalUrl)) return 'External registration URL must use HTTPS.';
    if (input.payment) return 'External registration cannot have a payment configuration.';
  } else if (input.registration.mode !== 'none') {
    if (!validWindow(input.registration)) return 'Registration window dates and override are invalid.';
    if (input.registration.maxCapacity !== null && (!Number.isInteger(input.registration.maxCapacity) || input.registration.maxCapacity < 1)) {
      return 'Capacity must be a positive whole number or unlimited.';
    }
    if (input.registration.mode === 'self_teams'
      && (!Number.isInteger(input.registration.minTeamSize) || !Number.isInteger(input.registration.maxTeamSize)
        || input.registration.minTeamSize < 2 || input.registration.minTeamSize > input.registration.maxTeamSize)) {
      return 'Team size limits are invalid.';
    }
  }
  if (input.payment && (
    input.registration.mode === 'none'
    || input.registration.mode === 'external'
    || !Number.isFinite(input.payment.amountInr)
    || input.payment.amountInr <= 0
    || !input.payment.payeeName.trim()
    || !/^[a-zA-Z0-9._-]+@upi$/.test(input.payment.payeeUpiId)
    || !Number.isFinite(input.payment.seatHoldHours)
    || input.payment.seatHoldHours < 0
  )) return 'Payment details must be valid; external and untracked events cannot take payment.';
  return null;
}

export function createFestival(ctx: ActionContext, input: Festival): ActionResult<Festival> {
  if (!isAdmin(ctx, 'manage_festivals')) return failure('forbidden', 'You cannot manage festivals.');
  const invalid = validFestival(input);
  if (invalid) return failure('validation', invalid);
  const state = getDemoSnapshot();
  if (state.festivals.some((festival) => festival.id === input.id || festival.slug === input.slug)) {
    return failure('duplicate', 'A festival with this id or slug already exists.');
  }
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const festival = { ...input, deletedAt: null, updatedAt: ctx.now, updatedBy: actor };
  commit(ctx, (current) => ({ ...current, festivals: [...current.festivals, festival] }), [
    adminAudit('festival', festival.id, festival.name.en, 'create', null, null, festival.name.en),
  ]);
  return { ok: true, data: festival };
}

export function updateFestival(
  ctx: ActionContext,
  input: { festivalId: string; changes: Partial<Festival> },
): ActionResult<Festival> {
  if (!isAdmin(ctx, 'manage_festivals')) return failure('forbidden', 'You cannot manage festivals.');
  const existing = getDemoSnapshot().festivals.find((item) => item.id === input.festivalId);
  if (!existing) return failure('not_found', 'The festival was not found.');
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const updated: Festival = {
    ...existing,
    ...input.changes,
    id: existing.id,
    deletedAt: existing.deletedAt,
    updatedAt: ctx.now,
    updatedBy: actor,
  };
  const invalid = validFestival(updated);
  if (invalid) return failure('validation', invalid);
  if (getDemoSnapshot().festivals.some((item) => item.id !== existing.id && item.slug === updated.slug)) {
    return failure('duplicate', 'A festival with this slug already exists.');
  }
  commit(ctx, (state) => ({
    ...state,
    festivals: state.festivals.map((item) => item.id === existing.id ? updated : item),
  }), [adminAudit('festival', existing.id, updated.name.en, 'update', 'details', existing, updated)]);
  return { ok: true, data: updated };
}

export function softDeleteFestival(ctx: ActionContext, input: { festivalId: string }): ActionResult<Festival> {
  if (!isAdmin(ctx, 'manage_festivals')) return failure('forbidden', 'You cannot manage festivals.');
  const existing = getDemoSnapshot().festivals.find((item) => item.id === input.festivalId);
  if (!existing) return failure('not_found', 'The festival was not found.');
  if (existing.deletedAt) return failure('conflict', 'This festival is already deleted.');
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const updated = { ...existing, deletedAt: ctx.now, updatedAt: ctx.now, updatedBy: actor };
  commit(ctx, (state) => ({
    ...state,
    festivals: state.festivals.map((item) => item.id === existing.id ? updated : item),
  }), [adminAudit('festival', existing.id, existing.name.en, 'soft_delete', 'deletedAt', null, ctx.now)]);
  return { ok: true, data: updated };
}

export function restoreFestival(ctx: ActionContext, input: { festivalId: string }): ActionResult<Festival> {
  if (!isAdmin(ctx, 'manage_festivals')) return failure('forbidden', 'You cannot manage festivals.');
  const existing = getDemoSnapshot().festivals.find((item) => item.id === input.festivalId);
  if (!existing) return failure('not_found', 'The festival was not found.');
  if (!existing.deletedAt) return failure('conflict', 'This festival is not deleted.');
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const updated = { ...existing, deletedAt: null, updatedAt: ctx.now, updatedBy: actor };
  commit(ctx, (state) => ({
    ...state,
    festivals: state.festivals.map((item) => item.id === existing.id ? updated : item),
  }), [adminAudit('festival', existing.id, existing.name.en, 'restore', 'deletedAt', existing.deletedAt, null)]);
  return { ok: true, data: updated };
}

export function createEvent(ctx: ActionContext, input: FestivalEvent): ActionResult<FestivalEvent> {
  if (!isAdmin(ctx, 'manage_events')) return failure('forbidden', 'You cannot manage events.');
  const invalid = validEvent(input);
  if (invalid) return failure('validation', invalid);
  if (getDemoSnapshot().events.some((event) => event.id === input.id)) {
    return failure('duplicate', 'An event with this id already exists.');
  }
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const event = { ...input, deletedAt: null, updatedAt: ctx.now, updatedBy: actor };
  commit(ctx, (state) => ({ ...state, events: [...state.events, event] }), [
    adminAudit('event', event.id, event.title.en, 'create', null, null, event.title.en),
  ]);
  return { ok: true, data: event };
}

export function updateEvent(
  ctx: ActionContext,
  input: { eventId: string; changes: Partial<FestivalEvent> },
): ActionResult<FestivalEvent> {
  if (!isAdmin(ctx, 'manage_events')) return failure('forbidden', 'You cannot manage events.');
  const existing = getDemoSnapshot().events.find((item) => item.id === input.eventId);
  if (!existing) return failure('not_found', 'The event was not found.');
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const updated: FestivalEvent = {
    ...existing,
    ...input.changes,
    id: existing.id,
    deletedAt: existing.deletedAt,
    updatedAt: ctx.now,
    updatedBy: actor,
  };
  const invalid = validEvent(updated);
  if (invalid) return failure('validation', invalid);
  const changedFields = [
    'festivalId',
    'title',
    'description',
    'category',
    'venue',
    'startsAt',
    'endsAt',
    'rules',
    'eligibility',
    'manualStatus',
    'statusNote',
    'overrideStartsAt',
    'overrideEndsAt',
    'registration',
    'payment',
  ] as const;
  const auditEntries = changedFields
    .filter((field) => JSON.stringify(existing[field]) !== JSON.stringify(updated[field]))
    .map((field) => adminAudit(
      'event',
      existing.id,
      updated.title.en,
      'update',
      field,
      existing[field],
      updated[field],
    ));
  if (auditEntries.length === 0) return { ok: true, data: existing };
  commit(ctx, (state) => ({
    ...state,
    events: state.events.map((item) => item.id === existing.id ? updated : item),
  }), auditEntries);
  return { ok: true, data: updated };
}

export function softDeleteEvent(ctx: ActionContext, input: { eventId: string }): ActionResult<FestivalEvent> {
  if (!isAdmin(ctx, 'manage_events')) return failure('forbidden', 'You cannot manage events.');
  const existing = getDemoSnapshot().events.find((item) => item.id === input.eventId);
  if (!existing) return failure('not_found', 'The event was not found.');
  if (existing.deletedAt) return failure('conflict', 'This event is already deleted.');
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const updated = { ...existing, deletedAt: ctx.now, updatedAt: ctx.now, updatedBy: actor };
  commit(ctx, (state) => ({
    ...state,
    events: state.events.map((item) => item.id === existing.id ? updated : item),
  }), [adminAudit('event', existing.id, existing.title.en, 'soft_delete', 'deletedAt', null, ctx.now)]);
  return { ok: true, data: updated };
}

export function restoreEvent(ctx: ActionContext, input: { eventId: string }): ActionResult<FestivalEvent> {
  if (!isAdmin(ctx, 'manage_events')) return failure('forbidden', 'You cannot manage events.');
  const existing = getDemoSnapshot().events.find((item) => item.id === input.eventId);
  if (!existing) return failure('not_found', 'The event was not found.');
  if (!existing.deletedAt) return failure('conflict', 'This event is not deleted.');
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const updated = { ...existing, deletedAt: null, updatedAt: ctx.now, updatedBy: actor };
  commit(ctx, (state) => ({
    ...state,
    events: state.events.map((item) => item.id === existing.id ? updated : item),
  }), [adminAudit('event', existing.id, existing.title.en, 'restore', 'deletedAt', existing.deletedAt, null)]);
  return { ok: true, data: updated };
}

export function setWindowOverride(
  ctx: ActionContext,
  input: { eventId?: string; festivalId?: string; kind: 'registration' | 'volunteer'; window: TimeWindow },
): ActionResult<TimeWindow> {
  if (!isAdmin(ctx, input.kind === 'registration' ? 'manage_registration_windows' : 'manage_volunteers')) {
    return failure('forbidden', 'You cannot manage this window.');
  }
  if (!validWindow(input.window)) return failure('validation', 'Window dates and override are invalid.');
  if (input.kind === 'registration') {
    const event = getDemoSnapshot().events.find((item) => item.id === input.eventId);
    if (!event || event.registration.mode === 'none' || event.registration.mode === 'external') {
      return failure('not_found', 'A tracked registration window was not found.');
    }
    const actor = signedInActor(ctx);
    if (!actor) return failure('forbidden', 'An active admin is required.');
    const updated = { ...event, registration: { ...event.registration, ...input.window }, updatedAt: ctx.now, updatedBy: actor };
    commit(ctx, (state) => ({
      ...state,
      events: state.events.map((item) => item.id === event.id ? updated : item),
    }), [adminAudit('event', event.id, event.title.en, 'update', 'registration.window', event.registration, updated.registration)]);
  } else {
    const festival = getDemoSnapshot().festivals.find((item) => item.id === input.festivalId);
    if (!festival) return failure('not_found', 'The festival was not found.');
    const actor = signedInActor(ctx);
    if (!actor) return failure('forbidden', 'An active admin is required.');
    const updated = { ...festival, volunteerWindow: input.window, updatedAt: ctx.now, updatedBy: actor };
    commit(ctx, (state) => ({
      ...state,
      festivals: state.festivals.map((item) => item.id === festival.id ? updated : item),
    }), [adminAudit('festival', festival.id, festival.name.en, 'update', 'volunteerWindow', festival.volunteerWindow, input.window)]);
  }
  return { ok: true, data: input.window };
}

export function adminSetRegistrationFlags(
  ctx: ActionContext,
  input: { registrationId: string; operation: 'verify' | 'reject' | 'check_in' | 'undo_check_in' },
): ActionResult<Registration> {
  const permission = input.operation === 'verify' || input.operation === 'reject'
    ? 'verify_payments'
    : 'door_checkin';
  if (!isAdmin(ctx, permission)) return failure('forbidden', 'You cannot update this registration.');
  const state = getDemoSnapshot();
  const existing = state.registrations.find((item) => item.id === input.registrationId);
  if (!existing) return failure('not_found', 'The registration was not found.');
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  let updated = existing;
  let field = '';
  let oldValue: unknown = null;
  let newValue: unknown = null;
  if (input.operation === 'verify' || input.operation === 'reject') {
    if (!existing.payment || existing.payment.status !== 'pending_verification') {
      return failure('conflict', 'Only a pending UPI payment can be verified or rejected.');
    }
    const status = input.operation === 'verify' ? 'verified' : 'rejected';
    updated = {
      ...existing,
      payment: {
        ...existing.payment,
        status,
        verifiedAt: ctx.now,
        verifiedBy: actor,
      },
    };
    field = 'payment.status';
    oldValue = existing.payment.status;
    newValue = status;
  } else {
    const checkedInAt = input.operation === 'check_in' ? ctx.now : null;
    const checkedInBy = input.operation === 'check_in' ? actor : null;
    if ((input.operation === 'check_in') === Boolean(existing.checkedInAt)) {
      return failure('conflict', input.operation === 'check_in' ? 'Already checked in.' : 'Not checked in.');
    }
    updated = { ...existing, checkedInAt, checkedInBy };
    field = 'checkedInAt';
    oldValue = existing.checkedInAt;
    newValue = checkedInAt;
  }
  const event = state.events.find((item) => item.id === existing.eventId);
  commit(ctx, (current) => ({
    ...current,
    registrations: current.registrations.map((item) => item.id === existing.id ? updated : item),
  }), [adminAudit('registration', existing.id, event?.title.en ?? null, 'update', field, oldValue, newValue)]);
  return { ok: true, data: updated };
}

export function adminWithdrawRegistration(
  ctx: ActionContext,
  input: { registrationId: string },
): ActionResult<Registration> {
  if (!isAdmin(ctx, 'view_registrations')) return failure('forbidden', 'You cannot withdraw registrations.');
  const state = getDemoSnapshot();
  const existing = state.registrations.find((item) => item.id === input.registrationId);
  if (!existing) return failure('not_found', 'The registration was not found.');
  if (existing.status !== 'active') return failure('conflict', 'This registration is already withdrawn.');
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const updated: Registration = {
    ...existing,
    status: 'withdrawn',
    withdrawnAt: ctx.now,
    withdrawnBy: actor,
    payment: existing.payment && ['pending_verification', 'verified'].includes(existing.payment.status)
      ? { ...existing.payment, status: 'refund_pending' }
      : existing.payment,
  };
  const event = state.events.find((item) => item.id === existing.eventId);
  const team = existing.teamId
    ? state.teamSets.find((item) => item.eventId === existing.eventId)?.teams.find((item) => item.id === existing.teamId)
    : undefined;
  const audits = [
    adminAudit('registration', existing.id, event?.title.en ?? null, 'update', 'status', existing.status, updated.status),
    ...(existing.payment?.status !== updated.payment?.status
      ? [adminAudit('registration', existing.id, event?.title.en ?? null, 'update', 'payment.status', existing.payment?.status, updated.payment?.status)]
      : []),
    ...(team
      ? [adminAudit('team', team.id, event?.title.en ?? team.name, 'update', 'registration.withdrawn', 'active', 'withdrawn')]
      : []),
  ];
  commit(ctx, (state) => ({
    ...state,
    registrations: state.registrations.map((item) => item.id === existing.id ? updated : item),
    teamSets: event?.registration.mode === 'self_teams' && existing.teamId
      ? state.teamSets.map((teamSet) => teamSet.eventId !== existing.eventId ? teamSet : {
        ...teamSet,
        teams: teamSet.teams.filter((team) => team.id !== existing.teamId),
      })
      : state.teamSets,
  }), audits);
  return { ok: true, data: updated };
}

export function adminUpdateRegistration(
  ctx: ActionContext,
  input: { registrationId: string; userName: string; userEmail: string; year: AcademicYear },
): ActionResult<Registration> {
  if (!isAdmin(ctx, 'view_registrations')) return failure('forbidden', 'You cannot edit registrations.');
  const state = getDemoSnapshot();
  const existing = state.registrations.find((item) => item.id === input.registrationId);
  if (!existing) return failure('not_found', 'The registration was not found.');
  const userName = input.userName.trim();
  const userEmail = input.userEmail.trim().toLowerCase();
  if (userName.length < 2 || userName.length > 80) return failure('validation', 'Name must be between 2 and 80 characters.');
  if (!/^[^@\s]+@students\.iitmandi\.ac\.in$/.test(userEmail)) {
    return failure('validation', 'Use the fictional student email format at @students.iitmandi.ac.in.');
  }
  if (!['Y1', 'Y2', 'Y3', 'Y4', 'PG'].includes(input.year)) return failure('validation', 'Choose a valid academic year.');
  const duplicate = state.registrations.some((item) =>
    item.id !== existing.id && item.eventId === existing.eventId && item.status === 'active'
    && item.userEmail.toLowerCase() === userEmail,
  );
  if (duplicate) return failure('duplicate', 'An active registration already uses this email.');
  const updated = { ...existing, userName, userEmail, year: input.year };
  const event = state.events.find((item) => item.id === existing.eventId);
  const entries = [
    ...(existing.userName !== userName ? [adminAudit('registration', existing.id, event?.title.en ?? null, 'update', 'userName', existing.userName, userName)] : []),
    ...(existing.userEmail !== userEmail ? [adminAudit('registration', existing.id, event?.title.en ?? null, 'update', 'userEmail', existing.userEmail, userEmail)] : []),
    ...(existing.year !== input.year ? [adminAudit('registration', existing.id, event?.title.en ?? null, 'update', 'year', existing.year, input.year)] : []),
  ];
  if (entries.length === 0) return { ok: true, data: existing };
  commit(ctx, (current) => ({
    ...current,
    registrations: current.registrations.map((item) => item.id === existing.id ? updated : item),
  }), entries);
  return { ok: true, data: updated };
}

export function generateTeams(
  ctx: ActionContext,
  input: { eventId: string; teamCount: number; seed: number; confirmRegenerate?: boolean },
): ActionResult<TeamSet> {
  if (!isAdmin(ctx, 'draft_teams')) return failure('forbidden', 'You cannot generate teams.');
  const state = getDemoSnapshot();
  const event = state.events.find((item) => item.id === input.eventId);
  if (!event || event.registration.mode !== 'core_teams') return failure('not_found', 'A core-team event was not found.');
  if (!Number.isInteger(input.teamCount) || input.teamCount < 1 || input.teamCount > 32) {
    return failure('validation', 'Team count must be between 1 and 32.');
  }
  if (!Number.isInteger(input.seed)) return failure('validation', 'Seed must be a whole number.');
  const existing = state.teamSets.find((item) => item.eventId === input.eventId);
  if (existing?.published && !input.confirmRegenerate) {
    return failure('conflict', 'Confirm regeneration because the current teams are published.');
  }
  const registrations = state.registrations.filter((item) => item.eventId === input.eventId);
  if (!registrations.some((item) => item.status === 'active')) return failure('validation', 'There are no active registrations to draft.');
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const teams = draftTeams(registrations, input.teamCount, input.seed)
    .map((team, index) => ({ ...team, eventId: input.eventId, id: `${input.eventId}-draft-team-${index + 1}` }));
  const teamSet: TeamSet = {
    eventId: input.eventId,
    teams,
    seed: input.seed,
    generatedAt: ctx.now,
    generatedBy: actor,
    published: false,
    publishedAt: null,
  };
  commit(ctx, (current) => ({
    ...current,
    teamSets: existing
      ? current.teamSets.map((item) => item.eventId === input.eventId ? teamSet : item)
      : [...current.teamSets, teamSet],
  }), [adminAudit('team', input.eventId, event.title.en, 'generate', 'seed', existing?.seed, input.seed)]);
  return { ok: true, data: teamSet };
}

export function moveTeamMember(
  ctx: ActionContext,
  input: { eventId: string; userId: string; toTeamId: string },
): ActionResult<TeamSet> {
  if (!isAdmin(ctx, 'manage_teams')) return failure('forbidden', 'You cannot move team members.');
  const current = getDemoSnapshot().teamSets.find((item) => item.eventId === input.eventId);
  if (!current) return failure('not_found', 'The event has no team set.');
  const source = current.teams.find((team) => team.members.some((member) => member.userId === input.userId));
  const destination = current.teams.find((team) => team.id === input.toTeamId);
  if (!source || !destination) return failure('not_found', 'The member or destination team was not found.');
  if (source.kind !== 'core' || destination.kind !== 'core') {
    return failure('validation', 'Manual draft moves are only available for core teams.');
  }
  if (source.id === destination.id) return { ok: true, data: current };
  const member = source.members.find((item) => item.userId === input.userId);
  if (!member) return failure('not_found', 'The team member was not found.');
  const teams = current.teams.map((team) => team.id === source.id
    ? { ...team, members: team.members.filter((item) => item.userId !== input.userId) }
    : team.id === destination.id
      ? { ...team, members: [...team.members, member] }
      : team);
  const updated = { ...current, teams };
  const event = getDemoSnapshot().events.find((item) => item.id === input.eventId);
  commit(ctx, (state) => ({
    ...state,
    teamSets: state.teamSets.map((item) => item.eventId === input.eventId ? updated : item),
  }), [adminAudit('team', input.eventId, event?.title.en ?? null, 'update', 'member.team', source.name, destination.name)]);
  return { ok: true, data: updated };
}

export function reassignCaptain(
  ctx: ActionContext,
  input: { eventId: string; teamId: string; userId: string },
): ActionResult<Team> {
  if (!isAdmin(ctx, 'manage_teams')) return failure('forbidden', 'You cannot reassign captains.');
  const state = getDemoSnapshot();
  const current = state.teamSets.find((item) => item.eventId === input.eventId);
  const team = current?.teams.find((item) => item.id === input.teamId);
  if (!current || !team || team.kind !== 'self') return failure('not_found', 'The self-formed team was not found.');
  const captain = team.members.find((member) => member.userId === input.userId);
  if (!captain) return failure('validation', 'Captain must be a team member.');
  const registration = state.registrations.find((item) =>
    item.eventId === input.eventId && item.teamId === team.id && item.status === 'active',
  );
  if (!registration) return failure('not_found', 'The active team registration was not found.');
  const student = state.demoStudents.find((item) => item.id === input.userId);
  if (!student?.email) return failure('validation', 'The new captain needs a seeded demo student identity.');
  const updatedTeam = { ...team, captainUserId: input.userId };
  const updated = { ...current, teams: current.teams.map((item) => item.id === team.id ? updatedTeam : item) };
  const updatedRegistration = {
    ...registration,
    userId: input.userId,
    userName: captain.name,
    userEmail: student.email,
    year: captain.year,
  };
  const event = state.events.find((item) => item.id === input.eventId);
  commit(ctx, (state) => ({
    ...state,
    teamSets: state.teamSets.map((item) => item.eventId === input.eventId ? updated : item),
    registrations: state.registrations.map((item) => item.id === registration.id ? updatedRegistration : item),
  }), [
    adminAudit('team', team.id, event?.title.en ?? team.name, 'update', 'captainUserId', team.captainUserId, input.userId),
    adminAudit('registration', registration.id, event?.title.en ?? null, 'update', 'userId', registration.userId, input.userId),
  ]);
  return { ok: true, data: updatedTeam };
}

export function adminRemoveTeamMember(
  ctx: ActionContext,
  input: { eventId: string; teamId: string; userId: string },
): ActionResult<Team> {
  if (!isAdmin(ctx, 'manage_teams')) return failure('forbidden', 'You cannot manage teams.');
  const current = getDemoSnapshot().teamSets.find((item) => item.eventId === input.eventId);
  const team = current?.teams.find((item) => item.id === input.teamId);
  if (!current || !team || team.kind !== 'self') return failure('not_found', 'The self-formed team was not found.');
  if (!team.members.some((member) => member.userId === input.userId)) return failure('not_found', 'The team member was not found.');
  if (team.captainUserId === input.userId) return failure('validation', 'Reassign the captain before removing them from the team.');
  const updatedTeam = {
    ...team,
    members: team.members.filter((member) => member.userId !== input.userId),
  };
  const updated = { ...current, teams: current.teams.map((item) => item.id === team.id ? updatedTeam : item) };
  const event = getDemoSnapshot().events.find((item) => item.id === input.eventId);
  commit(ctx, (state) => ({
    ...state,
    teamSets: state.teamSets.map((item) => item.eventId === input.eventId ? updated : item),
  }), [adminAudit('team', team.id, event?.title.en ?? team.name, 'update', 'member.removed', input.userId, null)]);
  return { ok: true, data: updatedTeam };
}

export function publishTeams(
  ctx: ActionContext,
  input: { eventId: string; published: boolean },
): ActionResult<TeamSet> {
  if (!isAdmin(ctx, 'publish_teams')) return failure('forbidden', 'You cannot publish teams.');
  const current = getDemoSnapshot().teamSets.find((item) => item.eventId === input.eventId);
  if (!current) return failure('not_found', 'The event has no team set.');
  const updated = { ...current, published: input.published, publishedAt: input.published ? ctx.now : null };
  const event = getDemoSnapshot().events.find((item) => item.id === input.eventId);
  commit(ctx, (state) => ({
    ...state,
    teamSets: state.teamSets.map((item) => item.eventId === input.eventId ? updated : item),
  }), [adminAudit('team', input.eventId, event?.title.en ?? null, input.published ? 'publish' : 'unpublish', 'published', current.published, input.published)]);
  return { ok: true, data: updated };
}

export function saveResult(
  ctx: ActionContext,
  input: { eventId: string; placements: Placement[]; summary: EventResult['summary'] },
): ActionResult<EventResult> {
  if (!isAdmin(ctx, 'manage_results')) return failure('forbidden', 'You cannot manage results.');
  const event = getDemoSnapshot().events.find((item) => item.id === input.eventId);
  if (!event) return failure('not_found', 'The event was not found.');
  if (!Array.isArray(input.placements) || input.placements.some((item, index) =>
    !Number.isInteger(item.rank) || item.rank !== index + 1 || !item.label.trim()
    || (item.score !== null && item.score.length > 40))) {
    return failure('validation', 'Placements need sequential ranks, labels, and short optional scores.');
  }
  if (input.summary && (
    !input.summary.en.trim()
    || input.summary.en.length > 3000
    || (input.summary.te !== undefined && input.summary.te.length > 3000)
  )) {
    return failure('validation', 'A result summary needs English text and must be at most 3000 characters.');
  }
  const current = getDemoSnapshot().results.find((item) => item.eventId === input.eventId);
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const result: EventResult = {
    eventId: input.eventId,
    published: current?.published ?? false,
    placements: input.placements,
    summary: input.summary,
    updatedAt: ctx.now,
    updatedBy: actor,
  };
  commit(ctx, (state) => ({
    ...state,
    results: current
      ? state.results.map((item) => item.eventId === input.eventId ? result : item)
      : [...state.results, result],
  }), [adminAudit('result', input.eventId, event.title.en, 'update', 'placements', current?.placements, result.placements)]);
  return { ok: true, data: result };
}

export function publishResult(
  ctx: ActionContext,
  input: { eventId: string; published: boolean },
): ActionResult<EventResult> {
  if (!isAdmin(ctx, 'manage_results')) return failure('forbidden', 'You cannot publish results.');
  const current = getDemoSnapshot().results.find((item) => item.eventId === input.eventId);
  if (!current) return failure('not_found', 'Save the result before publishing.');
  if (input.published && current.placements.length === 0) {
    return failure('validation', 'Add at least one placement before publishing results.');
  }
  const updated = { ...current, published: input.published, updatedAt: ctx.now };
  const event = getDemoSnapshot().events.find((item) => item.id === input.eventId);
  commit(ctx, (state) => ({
    ...state,
    results: state.results.map((item) => item.eventId === input.eventId ? updated : item),
  }), [adminAudit('result', input.eventId, event?.title.en ?? null, input.published ? 'publish' : 'unpublish', 'published', current.published, input.published)]);
  return { ok: true, data: updated };
}

function setAlumniStatus(
  ctx: ActionContext,
  profileId: string,
  status: AlumniProfile['status'],
): ActionResult<AlumniProfile> {
  if (!isAdmin(ctx, 'approve_alumni')) return failure('forbidden', 'You cannot review alumni profiles.');
  const current = getDemoSnapshot().alumni.find((item) => item.id === profileId);
  if (!current) return failure('not_found', 'The alumni profile was not found.');
  if (current.status !== 'pending') return failure('conflict', 'This profile is no longer pending.');
  const updated = { ...current, status };
  commit(ctx, (state) => ({
    ...state,
    alumni: state.alumni.map((item) => item.id === current.id ? updated : item),
  }), [adminAudit('alumni', current.id, current.name, 'update', 'status', current.status, status)]);
  return { ok: true, data: updated };
}

export function approveAlumni(ctx: ActionContext, input: { profileId: string }): ActionResult<AlumniProfile> {
  return setAlumniStatus(ctx, input.profileId, 'approved');
}

export function rejectAlumni(ctx: ActionContext, input: { profileId: string }): ActionResult<AlumniProfile> {
  return setAlumniStatus(ctx, input.profileId, 'rejected');
}

export function setComplaintStatus(
  ctx: ActionContext,
  input: { complaintId: string; status: ComplaintStatus },
): ActionResult<ConfidentialComplaint | AnonymousComplaint> {
  const current = getDemoSnapshot().complaints.find((item) => item.id === input.complaintId);
  if (!current) return failure('not_found', 'The complaint was not found.');
  if (!can(ctx.viewer, 'manage_complaints', { route: current.route }) || !ctx.viewer.id) {
    return failure('forbidden', 'You cannot manage this complaint.');
  }
  if (!['new', 'reviewing', 'resolved', 'dismissed'].includes(input.status)) {
    return failure('validation', 'Choose a valid complaint status.');
  }
  const updated = { ...current, status: input.status };
  commit(ctx, (state) => ({
    ...state,
    complaints: state.complaints.map((item) => item.id === current.id ? updated : item),
  }), [adminAudit('complaint', current.id, 'Complaint', 'update', 'status', current.status, input.status)]);
  return { ok: true, data: updated };
}

export function markComplaintRead(
  ctx: ActionContext,
  input: { complaintId: string },
): ActionResult<ConfidentialComplaint | AnonymousComplaint> {
  const current = getDemoSnapshot().complaints.find((item) => item.id === input.complaintId);
  if (!current) return failure('not_found', 'The complaint was not found.');
  if (!can(ctx.viewer, 'view_complaints', { route: current.route }) || !ctx.viewer.id) {
    return failure('forbidden', 'You cannot view this complaint.');
  }
  if (current.readAt) return { ok: true, data: current };
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin or advisor is required.');
  const updated = { ...current, readAt: ctx.now, readBy: actor };
  commit(ctx, (state) => ({
    ...state,
    complaints: state.complaints.map((item) => item.id === current.id ? updated : item),
  }), [adminAudit('complaint', current.id, 'Complaint', 'update', 'readAt', null, ctx.now)]);
  return { ok: true, data: updated };
}

export function escalateComplaint(
  ctx: ActionContext,
  input: { complaintId: string },
): ActionResult<ConfidentialComplaint | AnonymousComplaint> {
  if (!isAdmin(ctx, 'manage_complaints')) return failure('forbidden', 'Only core admins can escalate complaints.');
  const current = getDemoSnapshot().complaints.find((item) => item.id === input.complaintId);
  if (!current) return failure('not_found', 'The complaint was not found.');
  if (current.route === 'advisor_only') return { ok: true, data: current };
  const updated = { ...current, route: 'advisor_only' as const };
  commit(ctx, (state) => ({
    ...state,
    complaints: state.complaints.map((item) => item.id === current.id ? updated : item),
  }), [adminAudit('complaint', current.id, 'Complaint', 'update', 'route', current.route, updated.route)]);
  return { ok: true, data: updated };
}

export function addCommitteeMember(
  ctx: ActionContext,
  input: { name: string; email: string },
): ActionResult<DemoState['committee'][number]> {
  if (!isAdmin(ctx, 'manage_committee')) return failure('forbidden', 'You cannot manage the committee.');
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2 || name.length > 80) return failure('validation', 'Name must be between 2 and 80 characters.');
  if (!/^[^@\s]+@(?:students\.iitmandi\.ac\.in|iitmandi\.ac\.in)$/.test(email)) {
    return failure('validation', 'Use an @students.iitmandi.ac.in or @iitmandi.ac.in email.');
  }
  if (getDemoSnapshot().committee.some((item) => item.email.toLowerCase() === email)) {
    return failure('duplicate', 'This committee email already exists.');
  }
  const actor = signedInActor(ctx);
  if (!actor) return failure('forbidden', 'An active admin is required.');
  const member: DemoState['committee'][number] = {
    id: actionId('demo-admin'),
    name,
    email,
    role: 'admin',
    active: true,
    addedAt: ctx.now,
    addedBy: actor,
  };
  commit(ctx, (state) => ({ ...state, committee: [...state.committee, member] }), [
    adminAudit('committee', member.id, member.name, 'create', null, null, member.email),
  ]);
  return { ok: true, data: member };
}

export function setCommitteeActive(
  ctx: ActionContext,
  input: { memberId: string; active: boolean },
): ActionResult<DemoState['committee'][number]> {
  if (!isAdmin(ctx, 'manage_committee')) return failure('forbidden', 'You cannot manage the committee.');
  const state = getDemoSnapshot();
  const current = state.committee.find((item) => item.id === input.memberId && item.role === 'admin');
  if (!current) return failure('not_found', 'The core admin was not found.');
  if (!input.active && current.active
    && state.committee.filter((item) => item.role === 'admin' && item.active).length <= 2) {
    return failure('conflict', 'At least 2 active admins must remain on the committee.');
  }
  const updated = { ...current, active: input.active };
  commit(ctx, (snapshot) => ({
    ...snapshot,
    committee: snapshot.committee.map((item) => item.id === current.id ? updated : item),
  }), [adminAudit('committee', current.id, current.name, 'update', 'active', current.active, updated.active)]);
  return { ok: true, data: updated };
}

export function removeCommitteeMember(
  ctx: ActionContext,
  input: { memberId: string },
): ActionResult<DemoState['committee'][number]> {
  if (!isAdmin(ctx, 'manage_committee')) return failure('forbidden', 'You cannot manage the committee.');
  const state = getDemoSnapshot();
  const current = state.committee.find((item) => item.id === input.memberId && item.role === 'admin');
  if (!current) return failure('not_found', 'The core admin was not found.');
  if (current.active && state.committee.filter((item) => item.role === 'admin' && item.active).length <= 2) {
    return failure('conflict', 'At least 2 active admins must remain on the committee.');
  }
  commit(ctx, (snapshot) => ({
    ...snapshot,
    committee: snapshot.committee.filter((item) => item.id !== current.id),
  }), [adminAudit('committee', current.id, current.name, 'soft_delete', 'removed', false, true)]);
  return { ok: true, data: current };
}

export function recordExport(
  ctx: ActionContext,
  input: { label: string; rowCount: number; entityId?: string },
): ActionResult<null> {
  if (!isAdmin(ctx, 'export_csv')) return failure('forbidden', 'You cannot export this data.');
  const label = input.label.trim();
  if (!label || !Number.isInteger(input.rowCount) || input.rowCount < 0) {
    return failure('validation', 'Export label and row count are required.');
  }
  commit(ctx, (state) => state, [{
    entity: 'export',
    entityId: input.entityId ?? actionId('export'),
    entityLabel: label,
    action: 'export',
    field: 'rowCount',
    oldValue: null,
    newValue: String(input.rowCount),
  }]);
  return { ok: true, data: null };
}
