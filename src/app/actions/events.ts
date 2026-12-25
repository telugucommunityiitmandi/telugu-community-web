"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { tags } from "@/lib/cache";
import { runAction } from "@/server/run-action";
import { registerForEvent, submitUtr, withdrawRegistration } from "@/server/services/registrations";
import {
  createSelfTeam,
  joinTeamByCode,
  leaveTeam,
  removeTeamMember,
  setJoinCodeLocked,
  withdrawTeam,
} from "@/server/services/teams";

const eventId = z.string().uuid("Invalid event.");
const eventOnly = z.object({ eventId }).strict();

const registerInput = z
  .object({
    eventId,
    skill: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    playerRole: z.string().trim().min(1).max(40).optional(),
  })
  .strict();

const utrInput = z
  .object({ eventId, utr: z.string().trim().regex(/^\d{12}$/, "UTR must be exactly 12 digits.") })
  .strict();

const createTeamInput = z
  .object({ eventId, name: z.string().trim().min(2, "Team name is too short.").max(40, "Team name is too long.") })
  .strict();

const joinTeamInput = z
  .object({
    eventId,
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/, "Invalid code."),
  })
  .strict();

const lockInput = z.object({ eventId, locked: z.boolean() }).strict();
/** Better Auth user ids are text, not uuids. */
const removeMemberInput = z.object({ eventId, userId: z.string().min(1).max(128) }).strict();

export async function registerForEventAction(input: unknown) {
  return runAction(registerInput, input, async (ctx, data) => {
    const result = await registerForEvent(ctx, data);
    if (result.ok && result.data.reachedCapacity) updateTag(tags.seats(data.eventId));
    return result;
  });
}

export async function withdrawRegistrationAction(input: unknown) {
  return runAction(eventOnly, input, async (ctx, data) => {
    const result = await withdrawRegistration(ctx, data);
    if (result.ok) updateTag(tags.seats(data.eventId));
    return result;
  });
}

export async function submitUtrAction(input: unknown) {
  return runAction(utrInput, input, (ctx, data) => submitUtr(ctx, data));
}

export async function createSelfTeamAction(input: unknown) {
  return runAction(createTeamInput, input, async (ctx, data) => {
    const result = await createSelfTeam(ctx, data);
    if (result.ok && result.data.reachedCapacity) updateTag(tags.seats(data.eventId));
    return result;
  });
}

export async function joinTeamByCodeAction(input: unknown) {
  return runAction(joinTeamInput, input, (ctx, data) => joinTeamByCode(ctx, data));
}

export async function leaveTeamAction(input: unknown) {
  return runAction(eventOnly, input, (ctx, data) => leaveTeam(ctx, data));
}

export async function withdrawTeamAction(input: unknown) {
  return runAction(eventOnly, input, async (ctx, data) => {
    const result = await withdrawTeam(ctx, data);
    if (result.ok) updateTag(tags.seats(data.eventId));
    return result;
  });
}

export async function setJoinCodeLockedAction(input: unknown) {
  return runAction(lockInput, input, (ctx, data) => setJoinCodeLocked(ctx, data));
}

export async function removeTeamMemberAction(input: unknown) {
  return runAction(removeMemberInput, input, (ctx, data) => removeTeamMember(ctx, data));
}
