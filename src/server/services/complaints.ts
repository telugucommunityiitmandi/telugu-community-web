import "server-only";
import { withTx } from "@/db/tx";
import type { ActionContext, ActionResult, ActorRef, ComplaintStatus, ComplaintTarget } from "@/lib/types";
import { writeAudit } from "@/server/audit";
import { getActionContext } from "@/server/ctx";
import { asStudent, fail, ok, randomCode, sha256Hex } from "@/server/event-sql";
import * as repo from "@/server/repos/complaintsRepo";

const ANONYMOUS_DAILY_CAP = 200;
const routeFor = (target: ComplaintTarget) => (target === "core_member" ? "advisor_only" : "core_admins");
const staffRole = (actor: ActorRef): repo.StaffRole => (actor.role === "advisor" ? "advisor" : "admin");

/** Never log the body. Route is derived here; the client cannot choose it. */
export async function submitConfidentialComplaint(
  ctx: ActionContext,
  input: { target: ComplaintTarget; body: string },
): Promise<ActionResult<{ caseCode: string }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can submit a confidential complaint.");
  const caseCode = randomCode(12);
  await withTx(async (tx) => {
    await repo.insertConfidentialComplaint(tx, {
      ...input,
      route: routeFor(input.target),
      caseCodeHash: sha256Hex(caseCode),
      submitter: { userId: s.id, name: s.name, email: s.email },
    });
  });
  return ok({ caseCode });
}

/** Deliberately reads no session: anonymity must not depend on who is signed in. */
export async function submitAnonymousComplaint(input: {
  target: ComplaintTarget;
  body: string;
}): Promise<ActionResult<{ caseCode: string }>> {
  const caseCode = randomCode(12);
  return withTx(async (tx): Promise<ActionResult<{ caseCode: string }>> => {
    if ((await repo.countAnonymousToday(tx)) >= ANONYMOUS_DAILY_CAP) {
      return fail("unavailable", "Anonymous submissions are full for today. Try tomorrow or use the confidential option.");
    }
    await repo.insertAnonymousComplaint(tx, { ...input, route: routeFor(input.target), caseCodeHash: sha256Hex(caseCode) });
    return ok({ caseCode });
  });
}

export async function checkCaseCode(code: string): Promise<ActionResult<{ status: ComplaintStatus }>> {
  const status = await repo.findStatusByCodeHash(sha256Hex(code));
  return status ? ok({ status }) : fail("not_found", "No complaint matches that code.");
}

export async function countUnreadForCurrentViewer(): Promise<number> {
  const { viewer } = await getActionContext();
  if (viewer.role !== "admin" && viewer.role !== "advisor") return 0;
  return repo.countUnreadComplaints(viewer.role);
}

async function change(
  actor: ActorRef,
  id: string,
  field: "readAt" | "status" | "route",
  apply: (current: { status: ComplaintStatus; route: string; readAt: Date | null }) =>
    { patch: Parameters<typeof repo.patchComplaint>[2]; from: string; to: string } | null,
): Promise<ActionResult<{ id: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ id: string }>> => {
    const current = await repo.lockVisibleComplaint(tx, id, staffRole(actor));
    if (!current) return fail("not_found", "Complaint not found.");
    const next = apply(current);
    if (!next) return ok({ id });
    await repo.patchComplaint(tx, id, next.patch);
    // Audit records state changes only: never text or submitter.
    await writeAudit(tx, actor, [{ entity: "complaint", entityId: id, action: "update", field, oldValue: next.from, newValue: next.to }]);
    return ok({ id });
  });
}

export function markComplaintRead(actor: ActorRef, id: string) {
  return change(actor, id, "readAt", (c) =>
    c.readAt
      ? null
      : { patch: { readAt: new Date(), readById: actor.id, readByName: actor.name, readByRole: actor.role }, from: "unread", to: "read" },
  );
}

export function setComplaintStatus(actor: ActorRef, id: string, status: ComplaintStatus) {
  return change(actor, id, "status", (c) => (c.status === status ? null : { patch: { status }, from: c.status, to: status }));
}

/** Moves a complaint out of core-admin view. One-way for admins. */
export function escalateComplaint(actor: ActorRef, id: string) {
  return change(actor, id, "route", (c) =>
    c.route === "advisor_only" ? null : { patch: { route: "advisor_only" }, from: c.route, to: "advisor_only" },
  );
}
