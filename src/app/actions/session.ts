"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { studentProfiles } from "@/db/schema";
import { withTx } from "@/db/tx";
import { computeYearOfStudy, type IdentityProgramme } from "@/lib/identity";
import { getActionContext, requireRole } from "@/server/ctx";
import { getViewer } from "@/server/viewer";
import type { ActionResult, Viewer } from "@/lib/types";

const profileSchema = z.object({
  admissionYear: z.number().int().min(2000).max(2100),
  programme: z.enum(["ug", "pg"]),
});
const noInputSchema = z.undefined();

export async function getMyViewer(input?: unknown): Promise<Viewer> {
  noInputSchema.parse(input);
  return getViewer();
}

export async function updateMyProfile(input: unknown): Promise<ActionResult<Viewer>> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "validation",
      message: "Enter a valid admission year and programme.",
    };
  }

  const ctx = await getActionContext();
  const authorization = requireRole(ctx, ["student", "admin"]);
  if (!authorization.ok) return authorization;
  const userId = authorization.data.id;
  if (userId === null) {
    return {
      ok: false,
      code: "unauthenticated",
      message: "Sign in with your IIT Mandi account to continue.",
    };
  }

  await withTx(async (tx) => {
    await tx
      .update(studentProfiles)
      .set({
        admissionYear: parsed.data.admissionYear,
        programme: parsed.data.programme,
        yearSource: "manual",
        updatedAt: new Date(),
      })
      .where(eq(studentProfiles.userId, userId));
  });

  const programme: IdentityProgramme = parsed.data.programme;
  return {
    ok: true,
    data: {
      ...authorization.data,
      year: computeYearOfStudy(
        parsed.data.admissionYear,
        programme,
        new Date(),
      ),
    },
  };
}

export async function getUnreadComplaintCount(input?: unknown): Promise<number> {
  noInputSchema.parse(input);
  const ctx = await getActionContext();
  const authorization = requireRole(ctx, ["admin", "advisor"]);
  if (!authorization.ok) return 0;
  // Implemented in Prompt 5b; admin/advisor only.
  return 0;
}
