import "server-only";
import { z } from "zod";

export const id = z.string().uuid("Invalid id.");
const isoDate = z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date.");
const httpsUrl = z.string().trim().url("Invalid URL.").startsWith("https://", "Link must start with https://");
const text = (max: number) =>
  z.object({ en: z.string().trim().min(1, "English text is required.").max(max), te: z.string().trim().max(max).optional() });
const optionalText = (max: number) => text(max).nullable().optional();
const override = z.enum(["auto", "open", "closed"]);
const window = { opensAt: isoDate, closesAt: isoDate, override };
const capacity = z.number().int().positive().nullable();

export const festivalInput = z
  .object({
    slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.").max(60),
    termId: id,
    name: text(120),
    tagline: optionalText(160),
    description: text(2000),
    startsAt: isoDate,
    endsAt: isoDate,
    galleryUrl: httpsUrl.nullable().optional(),
    volunteerWindow: z.object(window),
  })
  .refine((f) => Date.parse(f.endsAt) >= Date.parse(f.startsAt), { message: "End must be after start.", path: ["endsAt"] })
  .refine((f) => Date.parse(f.volunteerWindow.closesAt) > Date.parse(f.volunteerWindow.opensAt), {
    message: "Volunteer window must close after it opens.",
    path: ["volunteerWindow"],
  });

const registration = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("none") }),
  z.object({ mode: z.literal("external"), externalUrl: httpsUrl }),
  z.object({ mode: z.literal("individual"), ...window, maxCapacity: capacity }),
  z.object({ mode: z.literal("core_teams"), ...window, maxCapacity: capacity }),
  z.object({
    mode: z.literal("self_teams"),
    ...window,
    maxCapacity: capacity,
    minTeamSize: z.number().int().min(1),
    maxTeamSize: z.number().int().min(1),
  }),
]);

export const eventInput = z
  .object({
    festivalId: id,
    title: text(120),
    description: text(3000),
    category: z.enum(["game", "competition", "puja", "food", "cultural", "workshop", "other"]),
    venue: text(160),
    startsAt: isoDate,
    endsAt: isoDate,
    rules: optionalText(4000),
    eligibility: optionalText(1000),
    registration,
    payment: z
      .object({
        amountInr: z.number().int().positive(),
        payeeName: z.string().trim().min(2).max(80),
        payeeUpiId: z.string().trim().regex(/^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9]{2,32}$/, "Invalid UPI ID."),
        seatHoldHours: z.number().int().min(1).max(720),
      })
      .nullable(),
  })
  .superRefine((e, c) => {
    const issue = (path: string, message: string) => c.addIssue({ code: "custom", path: [path], message });
    if (Date.parse(e.endsAt) <= Date.parse(e.startsAt)) issue("endsAt", "End must be after start.");
    const r = e.registration;
    if (r.mode !== "none" && r.mode !== "external" && Date.parse(r.closesAt) <= Date.parse(r.opensAt)) {
      issue("registration", "Registration must close after it opens.");
    }
    if (r.mode === "self_teams" && r.maxTeamSize < r.minTeamSize) issue("registration", "Max team size is below min.");
    if (e.payment && (r.mode === "none" || r.mode === "external")) issue("payment", "This mode cannot take payment.");
  });

export const statusInput = z
  .object({
    eventId: id,
    manualStatus: z.enum(["cancelled", "delayed", "rescheduled"]).nullable(),
    statusNote: optionalText(500),
    overrideStartsAt: isoDate.nullable(),
    overrideEndsAt: isoDate.nullable(),
  })
  .refine(
    (v) =>
      (v.overrideStartsAt === null) === (v.overrideEndsAt === null) &&
      (v.overrideStartsAt === null || v.overrideEndsAt === null || Date.parse(v.overrideEndsAt) > Date.parse(v.overrideStartsAt)),
    { message: "Set both new times, with end after start.", path: ["overrideStartsAt"] },
  );

export const overrideValue = override;

export type FestivalInput = z.output<typeof festivalInput>;
export type EventInput = z.output<typeof eventInput>;
export type StatusInput = z.output<typeof statusInput>;
export type Override = z.output<typeof override>;
