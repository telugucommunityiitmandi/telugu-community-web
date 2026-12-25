import "server-only";

import type { ActionContext, ActionResult, Viewer } from "@/lib/types";
import { getViewer } from "@/server/viewer";

export async function getActionContext(): Promise<ActionContext> {
  return {
    viewer: await getViewer(),
    now: new Date().toISOString(),
  };
}

export function requireAuth(ctx: ActionContext): ActionResult<Viewer> {
  if (ctx.viewer.role === "guest" || ctx.viewer.id === null) {
    return {
      ok: false,
      code: "unauthenticated",
      message: "Sign in with your IIT Mandi account to continue.",
    };
  }
  return { ok: true, data: ctx.viewer };
}

export function requireRole(
  ctx: ActionContext,
  roles: readonly Viewer["role"][],
): ActionResult<Viewer> {
  const authenticated = requireAuth(ctx);
  if (!authenticated.ok) return authenticated;
  if (!roles.includes(authenticated.data.role)) {
    return {
      ok: false,
      code: "forbidden",
      message: "You do not have permission to perform this action.",
    };
  }
  return authenticated;
}
