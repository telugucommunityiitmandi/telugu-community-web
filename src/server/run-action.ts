import "server-only";
import type { z } from "zod";
import type { ActionContext, ActionResult } from "@/lib/types";
import { getActionContext } from "@/server/ctx";
import { fail, mapUnexpected } from "@/server/event-sql";

/**
 * Standard shape for every student Server Action:
 *   parse (zod) -> build the context ON THE SERVER -> reject guests -> run the service.
 * The client never supplies the viewer, the clock, the role or any actor.
 */
export async function runAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  handler: (ctx: ActionContext, data: z.output<S>) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return fail("validation", parsed.error.issues[0]?.message ?? "Invalid input.");
  }
  // ADAPT: getActionContext() must resolve to an ActionContext ({ viewer, now }).
  const ctx = await getActionContext();
  if (ctx.viewer.role === "guest" || !ctx.viewer.id) {
    return fail("unauthenticated", "Sign in with your IIT Mandi email to continue.");
  }
  try {
    return await handler(ctx, parsed.data);
  } catch (e) {
    return mapUnexpected(e);
  }
}
