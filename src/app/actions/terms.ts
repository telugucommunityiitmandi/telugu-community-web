"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { tags } from "@/lib/cache";
import { runAdmin } from "@/server/run-admin";
import { createTerm } from "@/server/services/admin/terms";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.");

const termInput = z
  .object({
    label: z.string().trim().min(3, "Enter a label.").max(60),
    academicYear: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}$/, "Use the form 2026-27.")
      .refine((v) => (Number(v.slice(0, 4)) + 1) % 100 === Number(v.slice(5)), "Years must be consecutive, e.g. 2026-27."),
    kind: z.enum(["odd", "even"]),
    startDate: day,
    endDate: day,
  })
  .strict()
  .refine((t) => t.endDate > t.startDate, { message: "End date must be after start date.", path: ["endDate"] });

export async function createTermAction(input: unknown) {
  return runAdmin(termInput, input, async (actor, d) => {
    const result = await createTerm(actor, {
      label: d.label,
      academicYear: d.academicYear,
      kind: d.kind,
      startsAt: new Date(`${d.startDate}T00:00:00+05:30`),
      endsAt: new Date(`${d.endDate}T23:59:59+05:30`),
    });
    if (result.ok) updateTag(tags.catalog);
    return result;
  });
}
