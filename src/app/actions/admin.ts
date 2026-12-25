"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { tags } from "@/lib/cache";
import type { ActionResult } from "@/lib/types";
import { verifyAuditChain } from "@/server/audit";
import { ok } from "@/server/event-sql";
import { runAdmin, runStaffRead } from "@/server/run-admin";
import * as catalog from "@/server/services/admin/catalog";
import * as people from "@/server/services/admin/people";
import * as regs from "@/server/services/admin/registrations";
import { eventInput, festivalInput, id, overrideValue, statusInput } from "@/server/services/admin/schemas";
import { loadAdminSnapshot } from "@/server/services/admin/snapshot";
import * as teamOps from "@/server/services/admin/teams";

const userId = z.string().min(1).max(128);
const byId = z.object({ id }).strict();

/** Runs `refresh` only when the write succeeded. */
function then<T>(result: ActionResult<T>, refresh: (data: T) => void): ActionResult<T> {
  if (result.ok) refresh(result.data);
  return result;
}
const catalogChanged = (eventId?: string) => () => {
  updateTag(tags.catalog);
  if (eventId) updateTag(tags.seats(eventId));
};
const seatsChanged = (d: { eventId: string }) => updateTag(tags.seats(d.eventId));
const teamsChanged = (eventId: string) => () => updateTag(tags.teams(eventId));

/* reads */
export async function getAdminSnapshot() {
  return runStaffRead(async (actor) => ok(await loadAdminSnapshot(actor.role === "advisor" ? "advisor" : "admin")));
}
export async function verifyAuditChainAction() {
  return runStaffRead(async () => ok(await verifyAuditChain()));
}
/** Full backup for the committee. Never includes complaints. */
export async function exportEverythingAction() {
  return runAdmin(z.object({}).strict(), {}, async (actor) => {
    const all = await loadAdminSnapshot("admin");
    const data = { ...all, complaints: [] };
    await people.recordExport(actor, "everything", data.registrations.length);
    return ok({ exportedAt: new Date().toISOString(), data });
  });
}

/* festivals and events */
export async function createFestivalAction(input: unknown) {
  return runAdmin(festivalInput, input, async (a, d) => then(await catalog.createFestival(a, d), catalogChanged()));
}
export async function updateFestivalAction(input: unknown) {
  return runAdmin(z.object({ id, festival: festivalInput }), input, async (a, d) =>
    then(await catalog.updateFestival(a, d.id, d.festival), catalogChanged()));
}
export async function setFestivalDeletedAction(input: unknown) {
  return runAdmin(z.object({ id, deleted: z.boolean() }).strict(), input, async (a, d) =>
    then(await catalog.setFestivalDeleted(a, d.id, d.deleted), catalogChanged()));
}
export async function createEventAction(input: unknown) {
  return runAdmin(eventInput, input, async (a, d) => then(await catalog.createEvent(a, d), catalogChanged()));
}
export async function updateEventAction(input: unknown) {
  return runAdmin(z.object({ id, event: eventInput }), input, async (a, d) =>
    then(await catalog.updateEvent(a, d.id, d.event), catalogChanged(d.id)));
}
export async function setEventDeletedAction(input: unknown) {
  return runAdmin(z.object({ id, deleted: z.boolean() }).strict(), input, async (a, d) =>
    then(await catalog.setEventDeleted(a, d.id, d.deleted), catalogChanged(d.id)));
}
export async function setEventStatusAction(input: unknown) {
  return runAdmin(statusInput, input, async (a, d) => then(await catalog.setEventStatus(a, d), catalogChanged()));
}
export async function setRegistrationOverrideAction(input: unknown) {
  return runAdmin(z.object({ eventId: id, override: overrideValue }).strict(), input, async (a, d) =>
    then(await catalog.setRegistrationOverride(a, d.eventId, d.override), catalogChanged()));
}
export async function setVolunteerOverrideAction(input: unknown) {
  return runAdmin(z.object({ festivalId: id, override: overrideValue }).strict(), input, async (a, d) =>
    then(await catalog.setVolunteerOverride(a, d.festivalId, d.override), catalogChanged()));
}

/* registrations */
export async function setPaymentAction(input: unknown) {
  return runAdmin(
    z.object({ registrationId: id, decision: z.enum(["verify", "reject", "reopen", "refunded"]) }).strict(),
    input,
    async (a, d) => then(await regs.setPayment(a, d.registrationId, d.decision), seatsChanged),
  );
}
export async function setCheckInAction(input: unknown) {
  return runAdmin(z.object({ registrationId: id, checkedIn: z.boolean() }).strict(), input, (a, d) =>
    regs.setCheckIn(a, d.registrationId, d.checkedIn));
}
export async function adminWithdrawAction(input: unknown) {
  return runAdmin(z.object({ registrationId: id }).strict(), input, async (a, d) =>
    then(await regs.adminWithdraw(a, d.registrationId), (r) => {
      seatsChanged(r);
      updateTag(tags.teams(r.eventId));
    }));
}

/* teams and results */
export async function generateTeamsAction(input: unknown) {
  const schema = z
    .object({
      eventId: id,
      teamCount: z.number().int().min(2).max(32),
      seed: z.number().int().min(1).max(2147483647).optional(),
      confirmReplace: z.boolean().optional(),
    })
    .strict();
  return runAdmin(schema, input, async (a, d) => then(await teamOps.generateTeams(a, d), teamsChanged(d.eventId)));
}
export async function moveTeamMemberAction(input: unknown) {
  return runAdmin(z.object({ eventId: id, userId, toTeamId: id }).strict(), input, async (a, d) =>
    then(await teamOps.moveTeamMember(a, d), teamsChanged(d.eventId)));
}
export async function publishTeamsAction(input: unknown) {
  return runAdmin(z.object({ eventId: id, published: z.boolean() }).strict(), input, async (a, d) =>
    then(await teamOps.publishTeams(a, d.eventId, d.published), teamsChanged(d.eventId)));
}
export async function reassignCaptainAction(input: unknown) {
  return runAdmin(z.object({ teamId: id, userId }).strict(), input, async (a, d) =>
    then(await teamOps.reassignCaptain(a, d.teamId, d.userId), (r) => updateTag(tags.teams(r.eventId))));
}
export async function adminRemoveMemberAction(input: unknown) {
  return runAdmin(z.object({ teamId: id, userId }).strict(), input, async (a, d) =>
    then(await teamOps.adminRemoveMember(a, d.teamId, d.userId), (r) => updateTag(tags.teams(r.eventId))));
}
export async function saveResultAction(input: unknown) {
  const schema = z
    .object({
      eventId: id,
      published: z.boolean(),
      summary: z.object({ en: z.string().trim().min(1).max(1000), te: z.string().trim().max(1000).optional() }).nullable().optional(),
      placements: z
        .array(z.object({ rank: z.number().int().min(1), label: z.string().trim().min(1).max(120), score: z.string().trim().max(60).nullable() }))
        .max(50),
    })
    .strict();
  return runAdmin(schema, input, async (a, d) => then(await teamOps.saveResult(a, d), () => updateTag(tags.results(d.eventId))));
}

/* alumni, committee, exports */
export async function reviewAlumniAction(input: unknown) {
  return runAdmin(z.object({ id, decision: z.enum(["approved", "rejected"]) }).strict(), input, async (a, d) =>
    then(await people.reviewAlumni(a, d.id, d.decision), () => updateTag(tags.alumni)));
}
export async function addCommitteeMemberAction(input: unknown) {
  const schema = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().toLowerCase().regex(/^[^@\s]+@(students\.)?iitmandi\.ac\.in$/, "Use an IIT Mandi email."),
      role: z.enum(["admin", "advisor"]),
    })
    .strict();
  return runAdmin(schema, input, async (a, d) => then(await people.addCommitteeMember(a, d), () => updateTag(tags.advisor)));
}
export async function setCommitteeActiveAction(input: unknown) {
  return runAdmin(z.object({ id, active: z.boolean() }).strict(), input, async (a, d) =>
    then(await people.setCommitteeActive(a, d.id, d.active), () => updateTag(tags.advisor)));
}
export async function removeCommitteeMemberAction(input: unknown) {
  return runAdmin(byId, input, async (a, d) => then(await people.removeCommitteeMember(a, d.id), () => updateTag(tags.advisor)));
}
export async function recordExportAction(input: unknown) {
  return runAdmin(z.object({ label: z.string().trim().min(1).max(80), rowCount: z.number().int().min(0) }).strict(), input, (a, d) =>
    people.recordExport(a, d.label, d.rowCount));
}
