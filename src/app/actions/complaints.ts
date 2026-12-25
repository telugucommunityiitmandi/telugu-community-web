"use server";

import { z } from "zod";
import { graphemeLength } from "@/lib/grapheme";
import { runAction } from "@/server/run-action";
import { submitConfidentialComplaint } from "@/server/services/complaints";

const complaintInput = z
  .object({
    target: z.enum(["event_or_festival", "volunteers_or_logistics", "general", "core_member"]),
    body: z
      .string()
      .trim()
      .max(12000, "Complaint must be 20–3000 characters.")
      .refine((v) => {
        const n = graphemeLength(v);
        return n >= 20 && n <= 3000;
      }, "Complaint must be 20–3000 characters."),
  })
  .strict();

export async function submitComplaintAction(input: unknown) {
  return runAction(complaintInput, input, (ctx, data) => submitConfidentialComplaint(ctx, data));
}
