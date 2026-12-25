"use server";

import { z } from "zod";
import { runAction } from "@/server/run-action";
import { loadMyEventState } from "@/server/services/event-state";

const input = z.object({ eventId: z.string().uuid("Invalid event.") }).strict();

/** Viewer-scoped. The only source of payee details. Signature matches the Prompt 3b stub: (eventId). */
export async function getMyEventState(eventId: string) {
  return runAction(input, { eventId }, (ctx, data) => loadMyEventState(ctx, data.eventId));
}
