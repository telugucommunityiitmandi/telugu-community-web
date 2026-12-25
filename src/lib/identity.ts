import { ALLOWED_EMAIL_DOMAINS, ALLOWED_HD, UG_ROLL_PATTERN } from "@/config/identity";
import type { AcademicYear } from "@/lib/types";

export type IdentityProgramme = "ug" | "pg" | "unknown";

export interface ParsedInstituteEmail {
  rollNumber: string;
  admissionYear: number;
  programme: "ug";
}

function emailDomain(email: string): string {
  const normalized = email.trim().toLowerCase();
  const separator = normalized.lastIndexOf("@");
  return separator < 0 ? "" : normalized.slice(separator + 1);
}

export function isAllowedInstituteEmail(email: string): boolean {
  const domain = emailDomain(email);
  return ALLOWED_EMAIL_DOMAINS.some((allowedDomain) => allowedDomain === domain);
}

export function isAllowedHd(
  hd: string | null | undefined,
  allowedDomains: readonly string[] = ALLOWED_HD,
): boolean {
  if (allowedDomains.length === 0) return true;
  if (typeof hd !== "string") return false;
  const hostedDomain = hd.trim().toLowerCase();
  return allowedDomains.some(
    (allowedDomain) => allowedDomain.trim().toLowerCase() === hostedDomain,
  );
}

export function parseInstituteEmail(email: string): ParsedInstituteEmail | null {
  const normalized = email.trim().toLowerCase();
  const separator = normalized.lastIndexOf("@");
  if (separator < 0 || normalized.slice(separator + 1) !== "students.iitmandi.ac.in") {
    return null;
  }

  const localPart = normalized.slice(0, separator);
  const match = UG_ROLL_PATTERN.exec(localPart);
  if (!match) return null;

  return {
    rollNumber: localPart,
    admissionYear: 2000 + Number(match[1]),
    programme: "ug",
  };
}

export function computeYearOfStudy(
  admissionYear: number | null,
  programme: IdentityProgramme,
  now: Date,
): AcademicYear | null {
  if (programme === "pg") return "PG";
  if (programme !== "ug" || admissionYear === null || !Number.isFinite(now.getTime())) {
    return null;
  }

  const istNow = new Date(now.getTime() + 330 * 60 * 1000);
  const istYear = istNow.getUTCFullYear();
  const istMonth = istNow.getUTCMonth() + 1;
  const startYear = istMonth >= 7 ? istYear : istYear - 1;
  const yearOfStudy = startYear - admissionYear + 1;

  switch (yearOfStudy) {
    case 1:
      return "Y1";
    case 2:
      return "Y2";
    case 3:
      return "Y3";
    case 4:
      return "Y4";
    default:
      return null;
  }
}
