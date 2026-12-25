"use server";

import { z } from "zod";
import { publicReads } from "@/lib/public-reads";
import type { ActionResult, MyEventState } from "@/lib/types";
import { getActionContext, requireAuth } from "@/server/ctx";

const eventIdSchema = z.string().trim().min(1).max(200);

export async function getMyEventState(
  eventId: unknown,
): Promise<ActionResult<MyEventState>> {
  const parsed = eventIdSchema.safeParse(eventId);
  if (!parsed.success) {
    return {
      ok: false,
      code: "validation",
      message: "Enter a valid event id.",
    };
  }

  const ctx = await getActionContext();
  const authenticated = requireAuth(ctx);
  if (!authenticated.ok) return authenticated;

  const seats = await publicReads.getSeatSnapshot(parsed.data);
  // Prompt 4 fills registration, team and payee; payee details may only ever be returned from this action.
  return {
    ok: true,
    data: {
      registration: null,
      team: null,
      payee: null,
      seats,
    },
  };
}
