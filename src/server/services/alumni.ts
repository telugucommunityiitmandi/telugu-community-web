import "server-only";
import { and, count, eq, sql } from "drizzle-orm";
import { alumniProfiles } from "@/db/schema";
import { withTx } from "@/db/tx";
import type { ActionResult, AlumniTag } from "@/lib/types";
import { fail, ok } from "@/server/event-sql";

const PENDING_DAILY_CAP = 100;

export async function submitAlumniProfile(input: {
  name: string;
  batch: string;
  org: string;
  linkedinUrl: string | null;
  canHelpWith: AlumniTag[];
}): Promise<ActionResult<{ submitted: true }>> {
  return withTx(async (tx): Promise<ActionResult<{ submitted: true }>> => {
    const rows = await tx
      .select({ n: count() })
      .from(alumniProfiles)
      .where(and(eq(alumniProfiles.status, "pending"), sql`${alumniProfiles.submittedAt} > now() - interval '1 day'`));
    if (Number(rows[0]?.n ?? 0) >= PENDING_DAILY_CAP) return fail("unavailable", "Too many submissions today. Please try tomorrow.");
    await tx.insert(alumniProfiles).values({ ...input, status: "pending", consentGivenAt: new Date() });
    return ok({ submitted: true as const });
  });
}
