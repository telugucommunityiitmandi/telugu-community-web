import "server-only";
import type { z } from "zod";
import type { ActorRef, ActionContext, ActionResult } from "@/lib/types";
import { getActionContext } from "@/server/ctx";
import { fail, mapUnexpected, pgConstraint } from "@/server/event-sql";

type Staff = { ctx: ActionContext; actor: ActorRef };

async function staff(write: boolean): Promise<Staff | ActionResult<never>> {
  const ctx = await getActionContext();
  const v = ctx.viewer;
  if (!v.id) return fail("unauthenticated", "Sign in to continue.");
  if (v.role !== "admin" && (write || v.role !== "advisor")) return fail("forbidden", "Core team access only.");
  return { ctx, actor: { id: v.id, name: v.name, role: v.role === "advisor" ? "advisor" : "admin" } };
}

function mapAdminError(e: unknown): ActionResult<never> {
  if (pgConstraint(e) === "festivals_slug_unique") return fail("duplicate", "That URL slug is already used.");
  return mapUnexpected(e);
}

/** Admin-only mutation: parse, authorise on the server, run, map errors. */
export async function runAdmin<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  handler: (actor: ActorRef, data: z.output<S>) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  const who = await staff(true);
  if ("ok" in who) return who;
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return fail("validation", issue ? `${issue.path.join(".")}: ${issue.message}` : "Invalid input.");
  }
  try {
    return await handler(who.actor, parsed.data);
  } catch (e) {
    return mapAdminError(e);
  }
}

/** Read access for admins and the faculty advisor. */
export async function runStaffRead<T>(handler: (actor: ActorRef) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  const who = await staff(false);
  if ("ok" in who) return who;
  try {
    return await handler(who.actor);
  } catch (e) {
    return mapAdminError(e);
  }
}
