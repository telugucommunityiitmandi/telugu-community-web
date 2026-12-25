import "server-only";
import { and, count, desc, eq, isNull, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { complaintSubmitters, complaints } from "@/db/schema";
import type { ActorRef, Complaint, ComplaintRoute, ComplaintStatus, ComplaintTarget } from "@/lib/types";
import type { Tx } from "@/server/event-sql";

/** The ONLY module allowed to touch `complaints` / `complaint_submitters`. */
export type StaffRole = "admin" | "advisor";

/** Visibility rule: the advisor sees everything; core admins never see advisor_only rows. */
function visibleTo(role: StaffRole): SQL | undefined {
  return role === "advisor" ? undefined : eq(complaints.route, "core_admins");
}

interface NewComplaint {
  target: ComplaintTarget;
  body: string;
  route: ComplaintRoute;
  caseCodeHash: string;
}

export async function insertConfidentialComplaint(
  tx: Tx,
  input: NewComplaint & { submitter: { userId: string; name: string; email: string } },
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

/** No identity, no exact time: created_at stays NULL and the database sets the IST date. */
export async function insertAnonymousComplaint(tx: Tx, input: NewComplaint): Promise<void> {
  await tx.insert(complaints).values({
    channel: "anonymous",
    target: input.target,
    body: input.body,
    route: input.route,
    caseCodeHash: input.caseCodeHash,
  });
}

export async function countAnonymousToday(tx: Tx): Promise<number> {
  const rows = await tx
    .select({ n: count() })
    .from(complaints)
    .where(and(eq(complaints.channel, "anonymous"), sql`${complaints.createdDate} = (timezone('Asia/Kolkata', now()))::date`));
  return Number(rows[0]?.n ?? 0);
}

export async function findStatusByCodeHash(hash: string): Promise<ComplaintStatus | null> {
  const rows = await db.select({ status: complaints.status }).from(complaints).where(eq(complaints.caseCodeHash, hash)).limit(1);
  return rows[0]?.status ?? null;
}

export async function listComplaints(role: StaffRole): Promise<Complaint[]> {
  const rows = await db
    .select({ c: complaints, s: complaintSubmitters })
    .from(complaints)
    .leftJoin(complaintSubmitters, eq(complaintSubmitters.complaintId, complaints.id))
    .where(visibleTo(role))
    .orderBy(desc(complaints.createdDate), desc(complaints.createdAt));
  return rows.map(({ c, s }): Complaint => {
    const readBy: ActorRef | null =
      c.readById && c.readByName ? { id: c.readById, name: c.readByName, role: c.readByRole ?? "admin" } : null;
    const base = {
      id: c.id,
      target: c.target,
      body: c.body,
      status: c.status,
      route: c.route,
      readAt: c.readAt?.toISOString() ?? null,
      readBy,
      caseCodeHash: null, // never sent to the browser
    };
    if (c.channel === "anonymous") return { ...base, channel: "anonymous", createdDate: c.createdDate };
    return {
      ...base,
      channel: "confidential",
      createdAt: c.createdAt?.toISOString() ?? "",
      submittedBy: { userId: s?.userId ?? "", name: s?.name ?? "", email: s?.email ?? "" },
    };
  });
}

export async function countUnreadComplaints(role: StaffRole): Promise<number> {
  const rows = await db
    .select({ n: count() })
    .from(complaints)
    .where(and(eq(complaints.status, "new"), isNull(complaints.readAt), visibleTo(role)));
  return Number(rows[0]?.n ?? 0);
}

/** Locks one row the viewer is allowed to see; returns null otherwise. */
export async function lockVisibleComplaint(tx: Tx, id: string, role: StaffRole) {
  const rows = await tx
    .select({ id: complaints.id, status: complaints.status, route: complaints.route, readAt: complaints.readAt })
    .from(complaints)
    .where(and(eq(complaints.id, id), visibleTo(role)))
    .for("update");
  return rows[0] ?? null;
}

export async function patchComplaint(
  tx: Tx,
  id: string,
  patch: Partial<Pick<typeof complaints.$inferInsert, "status" | "route" | "readAt" | "readById" | "readByName" | "readByRole">>,
): Promise<void> {
  await tx.update(complaints).set(patch).where(eq(complaints.id, id));
}
