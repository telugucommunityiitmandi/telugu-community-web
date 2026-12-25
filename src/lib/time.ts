import type { EventDisplayStatus, FestivalEvent, Term, TimeWindow } from '@/lib/types';

type DateInput = Date | string;

const istFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  dateStyle: 'medium',
  timeStyle: 'short',
});

function toDate(value: DateInput): Date {
  return value instanceof Date ? value : new Date(value);
}

export function formatIST(value: DateInput, options?: Intl.DateTimeFormatOptions): string {
  const formatOptions = options
    ? { ...options, timeZone: 'Asia/Kolkata' }
    : { timeZone: 'Asia/Kolkata', dateStyle: 'medium' as const, timeStyle: 'short' as const };
  return new Intl.DateTimeFormat('en-IN', formatOptions).format(toDate(value));
}

export function istDateKey(value: DateInput): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(toDate(value));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function istDateOnly(value: DateInput): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'long',
  }).format(toDate(value));
}

export function getEffectiveTimes(
  event: Pick<FestivalEvent, 'startsAt' | 'endsAt' | 'overrideStartsAt' | 'overrideEndsAt'>,
) {
  return {
    startsAt: event.overrideStartsAt ?? event.startsAt,
    endsAt: event.overrideEndsAt ?? event.endsAt,
  };
}

export function getEventDisplayStatus(
  event: Pick<FestivalEvent, 'startsAt' | 'endsAt' | 'overrideStartsAt' | 'overrideEndsAt' | 'manualStatus'>,
  now: DateInput,
): EventDisplayStatus {
  const { startsAt, endsAt } = getEffectiveTimes(event);
  const time = toDate(now).getTime();
  const computed = time < Date.parse(startsAt)
    ? 'upcoming'
    : time < Date.parse(endsAt)
      ? 'live'
      : 'completed';

  return {
    computed,
    manual: event.manualStatus,
    effectiveStartsAt: startsAt,
    effectiveEndsAt: endsAt,
    showBanner: event.manualStatus === 'cancelled'
      || (event.manualStatus !== null && computed !== 'completed'),
  };
}

export function isWindowOpen(window: TimeWindow, now: DateInput): boolean {
  if (window.override === 'open') return true;
  if (window.override === 'closed') return false;
  const time = toDate(now).getTime();
  return Date.parse(window.opensAt) <= time && time < Date.parse(window.closesAt);
}

export function isEventRegistrationOpen(
  event: Pick<FestivalEvent, 'manualStatus' | 'registration'>,
  now: DateInput,
): boolean {
  if (
    event.manualStatus === 'cancelled'
    || event.registration.mode === 'none'
    || event.registration.mode === 'external'
  ) {
    return false;
  }
  return isWindowOpen(event.registration, now);
}

export function getCurrentTerm(terms: readonly Term[], now: DateInput): Term | null {
  const time = toDate(now).getTime();
  const current = terms.find(
    (term) => Date.parse(term.startsAt) <= time && time < Date.parse(term.endsAt),
  );
  if (current) return current;

  return [...terms]
    .filter((term) => Date.parse(term.startsAt) > time)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0] ?? null;
}

export { istFormatter };
