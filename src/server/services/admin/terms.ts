import "server-only";
import { terms } from "@/db/schema";
import { withTx } from "@/db/tx";
import type { ActionResult, ActorRef } from "@/lib/types";
import { writeAudit } from "@/server/audit";
import { fail, ok, pgConstraint } from "@/server/event-sql";

export async function createTerm(
  actor: ActorRef,
  input: { label: string; academicYear: string; kind: "odd" | "even"; startsAt: Date; endsAt: Date },
): Promise<ActionResult<{ id: string }>> {
  try {
    return await withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
      const row = (await tx.insert(terms).values(input).returning({ id: terms.id }))[0];
      if (!row) throw new Error("term insert failed");
      // The audit enum has no "term" value; logged under the festival catalogue to avoid a migration.
      await writeAudit(tx, actor, [
        { entity: "festival", entityId: row.id, entityLabel: input.label, action: "create", field: "term", newValue: `${input.academicYear} ${input.kind}` },
      ]);
      return ok({ id: row.id });
    });
  } catch (e) {
    if (pgConstraint(e) === "terms_year_kind_unique") return fail("duplicate", "That term already exists.");
    throw e;
  }
}
