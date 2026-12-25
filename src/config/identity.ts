export const ALLOWED_EMAIL_DOMAINS = [
  "students.iitmandi.ac.in",
  "iitmandi.ac.in",
] as const;

// Fill with observed values from the Day-1 test.
export const ALLOWED_HD: readonly string[] = [];

// Confirm against real emails from several batches/programmes.
export const UG_ROLL_PATTERN = /^b(\d{2})(\d{3})$/;

export const PG_ROLL_PATTERNS: readonly RegExp[] = [];
export const PHD_ROLL_PATTERNS: readonly RegExp[] = [];
