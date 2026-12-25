"use server";

import { z } from "zod";
import type { ActionResult, ActorRef } from "@/lib/types";
import { fail } from "@/server/event-sql";
import { runStaffRead } from "@/server/run-admin";
import { escalateComplaint, markComplaintRead, setComplaintStatus } from "@/server/services/complaints";

const id = z.string().uuid("Invalid id.");

/** Admins and the advisor may act, each only on complaints they can see. */
async function staffAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  handler: (actor: ActorRef, data: z.output<S>) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  return runStaffRead(async (actor) => {
    const parsed = schema.safeParse(input);
    if (!parsed.success) return fail("validation", "Invalid input.");
    return handler(actor, parsed.data);
  });
}

export async function markComplaintReadAction(input: unknown) {
  return staffAction(z.object({ id }).strict(), input, (a, d) => markComplaintRead(a, d.id));
}

export async function setComplaintStatusAction(input: unknown) {
  return staffAction(z.object({ id, status: z.enum(["new", "reviewing", "resolved", "dismissed"]) }).strict(), input, (a, d) =>
    setComplaintStatus(a, d.id, d.status));
}

export async function escalateComplaintAction(input: unknown) {
  return staffAction(z.object({ id }).strict(), input, async (a, d) => {
    if (a.role !== "admin") return fail("forbidden", "Only core admins escalate.");
    return escalateComplaint(a, d.id);
  });
}
