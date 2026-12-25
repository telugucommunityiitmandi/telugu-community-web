"use server";

import { z } from "zod";
import { graphemeLength } from "@/lib/grapheme";
import type { ActionResult } from "@/lib/types";
import { fail, mapUnexpected } from "@/server/event-sql";
import { submitAlumniProfile } from "@/server/services/alumni";
import { checkCaseCode, submitAnonymousComplaint } from "@/server/services/complaints";
import { verifyTurnstile, type TurnstileAction } from "@/server/turnstile";

const turnstileToken = z.string().min(1, "Complete the verification check.").max(2048);

const anonymousInput = z
  .object({
    target: z.enum(["event_or_festival", "volunteers_or_logistics", "general", "core_member"]),
    body: z.string().trim().max(12000, "Complaint must be 20–3000 characters.").refine((v) => {
      const n = graphemeLength(v);
      return n >= 20 && n <= 3000;
    }, "Complaint must be 20–3000 characters."),
    turnstileToken,
  })
  .strict();

const caseInput = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{12}$/, "Case codes are 12 characters."),
    turnstileToken,
  })
  .strict();

const alumniInput = z
  .object({
    name: z.string().trim().min(2).max(80),
    batch: z.string().trim().regex(/^(19|20)\d{2}$/, "Batch must be a year, e.g. 2019."),
    org: z.string().trim().min(2).max(120),
    linkedinUrl: z
      .string()
      .trim()
      .max(200)
      .regex(/^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/in\/\S+$/, "Use your https://linkedin.com/in/ profile link.")
      .nullable(),
    canHelpWith: z.array(z.enum(["internships", "ms_phd", "consulting", "core_bio_tech", "startups", "other"])).min(1, "Pick at least one tag."),
    consent: z.literal(true, { message: "Consent is required." }),
    turnstileToken,
  })
  .strict();

/** Unauthenticated writes: Turnstile first, then the database. Nothing about the caller is read or logged. */
async function runPublic<S extends z.ZodType<{ turnstileToken: string }>, T>(
  schema: S,
  input: unknown,
  action: TurnstileAction,
  handler: (data: z.output<S>) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("validation", parsed.error.issues[0]?.message ?? "Invalid input.");
  const verdict = await verifyTurnstile(parsed.data.turnstileToken, action);
  if (verdict === "failed") return fail("verification_failed", "Verification failed. Please try again.");
  if (verdict === "unavailable") return fail("unavailable", "Verification is unavailable right now.");
  try {
    return await handler(parsed.data);
  } catch (e) {
    return mapUnexpected(e);
  }
}

export async function submitAnonymousComplaintAction(input: unknown) {
  return runPublic(anonymousInput, input, "anonymous_complaint", (d) =>
    submitAnonymousComplaint({ target: d.target, body: d.body }));
}

export async function checkCaseCodeAction(input: unknown) {
  return runPublic(caseInput, input, "case_code", (d) => checkCaseCode(d.code));
}

export async function submitAlumniProfileAction(input: unknown) {
  return runPublic(alumniInput, input, "alumni_optin", (d) =>
    submitAlumniProfile({ name: d.name, batch: d.batch, org: d.org, linkedinUrl: d.linkedinUrl, canHelpWith: d.canHelpWith }));
}
