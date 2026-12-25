import "server-only";
import { withTx } from "@/db/tx";
import type { ActionContext, ActionResult, ComplaintTarget } from "@/lib/types";
import { asStudent, fail, ok, randomCode, sha256Hex } from "@/server/event-sql";
import { insertConfidentialComplaint } from "@/server/repos/complaintsRepo";

/** Never log the body. Route is derived here; the client cannot choose it. */
export async function submitConfidentialComplaint(
  ctx: ActionContext,
  input: { target: ComplaintTarget; body: string },
): Promise<ActionResult<{ caseCode: string }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can submit a confidential complaint.");
  const caseCode = randomCode(12);
  await withTx(async (tx) => {
    await insertConfidentialComplaint(tx, {
      target: input.target,
      body: input.body,
      route: input.target === "core_member" ? "advisor_only" : "core_admins",
      caseCodeHash: sha256Hex(caseCode),
      submitter: { userId: s.id, name: s.name, email: s.email },
    });
  });
  return ok({ caseCode });
}
