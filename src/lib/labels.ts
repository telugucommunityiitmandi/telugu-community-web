import type {
  ComplaintStatus,
  ComputedStatus,
  EventCategory,
  ManualStatus,
  PaymentStatus,
  RegistrationMode,
  Role,
} from "@/lib/types";

export function getEventStatusLabel(status: ComputedStatus | ManualStatus): string {
  switch (status) {
    case "upcoming":
      return "Upcoming";
    case "live":
      return "Live Now";
    case "completed":
      return "Completed";
    case "cancelled":
      return "Cancelled";
    case "delayed":
      return "Delayed";
    case "rescheduled":
      return "Rescheduled";
  }
}

export function getEventCategoryLabel(category: EventCategory): string {
  switch (category) {
    case "game":
      return "Game";
    case "competition":
      return "Competition";
    case "puja":
      return "Puja";
    case "food":
      return "Food";
    case "cultural":
      return "Cultural";
    case "workshop":
      return "Workshop";
    case "other":
      return "Other";
  }
}

export function getRegistrationModeLabel(mode: RegistrationMode): string {
  switch (mode) {
    case "none":
      return "No registration";
    case "external":
      return "External registration";
    case "individual":
      return "Individual registration";
    case "core_teams":
      return "Core teams";
    case "self_teams":
      return "Self-formed teams";
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case "not_required":
      return "No payment required";
    case "awaiting_utr":
      return "Awaiting UTR";
    case "pending_verification":
      return "Pending verification";
    case "verified":
      return "Verified";
    case "rejected":
      return "Rejected";
    case "refund_pending":
      return "Refund pending";
    case "refunded":
      return "Refunded";
  }
}

export function getRoleLabel(role: Role): string {
  switch (role) {
    case "guest":
      return "Guest";
    case "student":
      return "Student";
    case "admin":
      return "Core Team Admin";
    case "advisor":
      return "Faculty Advisor";
  }
}

export function getComplaintStatusLabel(status: ComplaintStatus): string {
  switch (status) {
    case "new":
      return "New";
    case "reviewing":
      return "Reviewing";
    case "resolved":
      return "Resolved";
    case "dismissed":
      return "Dismissed";
  }
}

export function ordinal(value: number): string {
  const absoluteValue = Math.abs(value);
  const lastTwoDigits = absoluteValue % 100;
  const suffix = lastTwoDigits >= 11 && lastTwoDigits <= 13
    ? "th"
    : absoluteValue % 10 === 1
      ? "st"
      : absoluteValue % 10 === 2
        ? "nd"
        : absoluteValue % 10 === 3
          ? "rd"
          : "th";

  return `${value}${suffix}`;
}
