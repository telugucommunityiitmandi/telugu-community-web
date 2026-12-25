import "server-only";
import { sql } from "drizzle-orm";
import { complaintSubmitters, complaints } from "@/db/schema";
import type { ComplaintRoute, ComplaintTarget } from "@/lib/types";
import type { Tx } from "@/server/event-sql";

/**
 * The ONLY module allowed to touch `complaints` / `complaint_submitters`.
 * Prompt 5b adds the anonymous insert, the viewer-scoped list and status updates here.
 */
export async function insertConfidentialComplaint(
  tx: Tx,
  input: {
    target: ComplaintTarget;
    body: string;
    route: ComplaintRoute;
    caseCodeHash: string;
    submitter: { userId: string; name: string; email: string };
  },
): Promise<void> {
  const rows = await tx
    .insert(complaints)
    .values({
      channel: "confidential",
      target: input.target,
      body: input.body,
      route: input.route,
      createdAt: sql`now()`,
      caseCodeHash: input.caseCodeHash,
    })
    .returning({ id: complaints.id });
  const row = rows[0];
  if (!row) throw new Error("complaint insert returned no row");
  await tx.insert(complaintSubmitters).values({
    complaintId: row.id,
    userId: input.submitter.userId,
    name: input.submitter.name,
    email: input.submitter.email,
  });
}
