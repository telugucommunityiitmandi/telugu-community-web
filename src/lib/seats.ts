import type { FestivalEvent, Registration } from '@/lib/types';

export function holdsSeat(
  registration: Registration,
  event: FestivalEvent,
  now: Date | string,
): boolean {
  if (registration.status !== 'active') return false;

  const paymentStatus = registration.payment?.status ?? 'not_required';
  if (
    paymentStatus === 'pending_verification'
    || paymentStatus === 'verified'
    || paymentStatus === 'not_required'
  ) {
    return true;
  }
  if (paymentStatus !== 'awaiting_utr') return false;

  const holdHours = event.payment?.seatHoldHours ?? 0;
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now);
  return nowMs < Date.parse(registration.createdAt) + holdHours * 60 * 60 * 1000;
}

export function seatsTaken(
  event: FestivalEvent,
  registrations: readonly Registration[],
  now: Date | string,
): number {
  const holding = registrations.filter(
    (registration) =>
      registration.eventId === event.id && holdsSeat(registration, event, now),
  );
  if (event.registration.mode !== 'self_teams') return holding.length;
  return new Set(holding.map((registration) => registration.teamId ?? registration.id)).size;
}

export function isFull(
  event: FestivalEvent,
  registrations: readonly Registration[],
  now: Date | string,
): boolean {
  const { registration } = event;
  if (
    registration.mode === 'none'
    || registration.mode === 'external'
    || registration.maxCapacity === null
  ) {
    return false;
  }
  return seatsTaken(event, registrations, now) >= registration.maxCapacity;
}
