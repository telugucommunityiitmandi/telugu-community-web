"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { tags } from "@/lib/cache";
import { runAction } from "@/server/run-action";
import {
  joinCommunity,
  leaveCommunity,
  loadMyCommunityState,
  volunteerSignup,
  volunteerWithdraw,
} from "@/server/services/community";

const nothing = z.object({}).strict();
const festivalId = z.string().uuid("Invalid festival.");
const signupInput = z
  .object({ festivalId, area: z.enum(["decoration", "food", "games", "registration_desk", "any"]) })
  .strict();
const withdrawInput = z.object({ festivalId }).strict();

export async function joinCommunityAction() {
  return runAction(nothing, {}, async (ctx) => {
    const result = await joinCommunity(ctx);
    if (result.ok) updateTag(tags.communityCount);
    return result;
  });
}

export async function leaveCommunityAction() {
  return runAction(nothing, {}, async (ctx) => {
    const result = await leaveCommunity(ctx);
    if (result.ok) updateTag(tags.communityCount);
    return result;
  });
}

export async function volunteerSignupAction(input: unknown) {
  return runAction(signupInput, input, (ctx, data) => volunteerSignup(ctx, data));
}

export async function volunteerWithdrawAction(input: unknown) {
  return runAction(withdrawInput, input, (ctx, data) => volunteerWithdraw(ctx, data));
}

/** Read-only: the viewer's own membership and volunteer sign-ups. */
export async function getMyCommunityState() {
  return runAction(nothing, {}, (ctx) => loadMyCommunityState(ctx));
}
