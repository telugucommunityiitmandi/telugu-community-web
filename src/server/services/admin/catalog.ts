import "server-only";
import { and, count, eq, isNull } from "drizzle-orm";
import { events, festivals, registrations } from "@/db/schema";
import { withTx } from "@/db/tx";
import type { ActionResult, ActorRef } from "@/lib/types";
import { writeAudit } from "@/server/audit";
import { fail, lockEvent, ok } from "@/server/event-sql";
import { diffEntries } from "@/server/services/admin/diff";
import type { EventInput, FestivalInput, Override, StatusInput } from "@/server/services/admin/schemas";

const stamp = (actor: ActorRef) => ({
  updatedAt: new Date(),
  updatedById: actor.id,
  updatedByName: actor.name,
  updatedByRole: actor.role,
});

function festivalColumns(f: FestivalInput) {
  return {
    slug: f.slug,
    termId: f.termId,
    nameEn: f.name.en,
    nameTe: f.name.te || null,
    taglineEn: f.tagline?.en ?? null,
    taglineTe: f.tagline?.te || null,
    descriptionEn: f.description.en,
    descriptionTe: f.description.te || null,
    startsAt: new Date(f.startsAt),
    endsAt: new Date(f.endsAt),
    galleryUrl: f.galleryUrl ?? null,
    volunteerOpensAt: new Date(f.volunteerWindow.opensAt),
    volunteerClosesAt: new Date(f.volunteerWindow.closesAt),
    volunteerOverride: f.volunteerWindow.override,
  };
}

function eventColumns(e: EventInput) {
  const r = e.registration;
  const windowed = r.mode === "individual" || r.mode === "core_teams" || r.mode === "self_teams" ? r : null;
  return {
    festivalId: e.festivalId,
    titleEn: e.title.en,
    titleTe: e.title.te || null,
    descriptionEn: e.description.en,
    descriptionTe: e.description.te || null,
    category: e.category,
    venueEn: e.venue.en,
    venueTe: e.venue.te || null,
    startsAt: new Date(e.startsAt),
    endsAt: new Date(e.endsAt),
    rulesEn: e.rules?.en ?? null,
    rulesTe: e.rules?.te || null,
    eligibilityEn: e.eligibility?.en ?? null,
    eligibilityTe: e.eligibility?.te || null,
    registrationMode: r.mode,
    externalUrl: r.mode === "external" ? r.externalUrl : null,
    regOpensAt: windowed ? new Date(windowed.opensAt) : null,
    regClosesAt: windowed ? new Date(windowed.closesAt) : null,
    regOverride: windowed ? windowed.override : ("auto" as const),
    maxCapacity: windowed ? windowed.maxCapacity : null,
    minTeamSize: r.mode === "self_teams" ? r.minTeamSize : null,
    maxTeamSize: r.mode === "self_teams" ? r.maxTeamSize : null,
    paymentAmountInr: e.payment?.amountInr ?? null,
    payeeName: e.payment?.payeeName ?? null,
    payeeUpiId: e.payment?.payeeUpiId ?? null,
    seatHoldHours: e.payment?.seatHoldHours ?? 24,
  };
}

export async function createFestival(actor: ActorRef, input: FestivalInput): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const rows = await tx.insert(festivals).values({ ...festivalColumns(input), ...stamp(actor) }).returning({ id: festivals.id });
    const row = rows[0];
    if (!row) throw new Error("festival insert failed");
    await writeAudit(tx, actor, [{ entity: "festival", entityId: row.id, entityLabel: input.name.en, action: "create" }]);
    return ok({ id: row.id });
  });
}

export async function updateFestival(actor: ActorRef, festivalId: string, input: FestivalInput): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const before = (await tx.select().from(festivals).where(eq(festivals.id, festivalId)).for("update"))[0];
    if (!before) return fail("not_found", "Festival not found.");
    const next = festivalColumns(input);
    await tx.update(festivals).set({ ...next, ...stamp(actor) }).where(eq(festivals.id, festivalId));
    await writeAudit(tx, actor, diffEntries({ entity: "festival", entityId: festivalId, entityLabel: input.name.en }, before, next));
    return ok({ id: festivalId });
  });
}

/** Deleting a festival also hides its events; restore brings back exactly those (same timestamp). */
export async function setFestivalDeleted(actor: ActorRef, festivalId: string, deleted: boolean): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const before = (await tx.select().from(festivals).where(eq(festivals.id, festivalId)).for("update"))[0];
    if (!before) return fail("not_found", "Festival not found.");
    if (deleted === (before.deletedAt !== null)) return ok({ id: festivalId });
    const at = new Date();
    if (deleted) {
      await tx.update(events).set({ deletedAt: at }).where(and(eq(events.festivalId, festivalId), isNull(events.deletedAt)));
    } else if (before.deletedAt) {
      await tx.update(events).set({ deletedAt: null }).where(and(eq(events.festivalId, festivalId), eq(events.deletedAt, before.deletedAt)));
    }
    await tx.update(festivals).set({ deletedAt: deleted ? at : null, ...stamp(actor) }).where(eq(festivals.id, festivalId));
    await writeAudit(tx, actor, [
      { entity: "festival", entityId: festivalId, entityLabel: before.nameEn, action: deleted ? "soft_delete" : "restore" },
    ]);
    return ok({ id: festivalId });
  });
}

export async function createEvent(actor: ActorRef, input: EventInput): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const fest = (await tx.select({ deletedAt: festivals.deletedAt }).from(festivals).where(eq(festivals.id, input.festivalId)))[0];
    if (!fest || fest.deletedAt) return fail("not_found", "Festival not found.");
    const rows = await tx.insert(events).values({ ...eventColumns(input), ...stamp(actor) }).returning({ id: events.id });
    const row = rows[0];
    if (!row) throw new Error("event insert failed");
    await writeAudit(tx, actor, [{ entity: "event", entityId: row.id, entityLabel: input.title.en, action: "create" }]);
    return ok({ id: row.id });
  });
}

export async function updateEvent(actor: ActorRef, eventId: string, input: EventInput): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    if (!(await lockEvent(tx, eventId))) return fail("not_found", "Event not found.");
    const before = (await tx.select().from(events).where(eq(events.id, eventId)))[0];
    if (!before) return fail("not_found", "Event not found.");
    const next = eventColumns(input);
    if (next.registrationMode !== before.registrationMode) {
      const active = await tx.select({ n: count() }).from(registrations)
        .where(and(eq(registrations.eventId, eventId), eq(registrations.status, "active")));
      if (Number(active[0]?.n ?? 0) > 0) {
        return fail("conflict", "Withdraw existing registrations before changing the registration mode.");
      }
    }
    await tx.update(events).set({ ...next, ...stamp(actor) }).where(eq(events.id, eventId));
    await writeAudit(tx, actor, diffEntries({ entity: "event", entityId: eventId, entityLabel: input.title.en }, before, next));
    return ok({ id: eventId });
  });
}

export async function setEventDeleted(actor: ActorRef, eventId: string, deleted: boolean): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const before = (await tx.select({ title: events.titleEn }).from(events).where(eq(events.id, eventId)).for("update"))[0];
    if (!before) return fail("not_found", "Event not found.");
    await tx.update(events).set({ deletedAt: deleted ? new Date() : null, ...stamp(actor) }).where(eq(events.id, eventId));
    await writeAudit(tx, actor, [
      { entity: "event", entityId: eventId, entityLabel: before.title, action: deleted ? "soft_delete" : "restore" },
    ]);
    return ok({ id: eventId });
  });
}

export async function setEventStatus(actor: ActorRef, input: StatusInput): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const before = (await tx.select().from(events).where(eq(events.id, input.eventId)).for("update"))[0];
    if (!before) return fail("not_found", "Event not found.");
    const next = {
      manualStatus: input.manualStatus,
      statusNoteEn: input.statusNote?.en ?? null,
      statusNoteTe: input.statusNote?.te || null,
      overrideStartsAt: input.overrideStartsAt ? new Date(input.overrideStartsAt) : null,
      overrideEndsAt: input.overrideEndsAt ? new Date(input.overrideEndsAt) : null,
    };
    await tx.update(events).set({ ...next, ...stamp(actor) }).where(eq(events.id, input.eventId));
    await writeAudit(tx, actor, diffEntries({ entity: "event", entityId: input.eventId, entityLabel: before.titleEn }, before, next));
    return ok({ id: input.eventId });
  });
}

export async function setRegistrationOverride(actor: ActorRef, eventId: string, value: Override): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const before = (await tx.select().from(events).where(eq(events.id, eventId)).for("update"))[0];
    if (!before) return fail("not_found", "Event not found.");
    await tx.update(events).set({ regOverride: value, ...stamp(actor) }).where(eq(events.id, eventId));
    await writeAudit(tx, actor, diffEntries({ entity: "event", entityId: eventId, entityLabel: before.titleEn }, before, { regOverride: value }));
    return ok({ id: eventId });
  });
}

export async function setVolunteerOverride(actor: ActorRef, festivalId: string, value: Override): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const before = (await tx.select().from(festivals).where(eq(festivals.id, festivalId)).for("update"))[0];
    if (!before) return fail("not_found", "Festival not found.");
    await tx.update(festivals).set({ volunteerOverride: value, ...stamp(actor) }).where(eq(festivals.id, festivalId));
    await writeAudit(tx, actor, diffEntries({ entity: "festival", entityId: festivalId, entityLabel: before.nameEn }, before, { volunteerOverride: value }));
    return ok({ id: festivalId });
  });
}
