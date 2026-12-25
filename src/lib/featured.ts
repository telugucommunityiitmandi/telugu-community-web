import type { PublicFestivalEvent } from "@/lib/public-types";
import { getEventDisplayStatus } from "@/lib/time";

export function pickFeatured(
  events: PublicFestivalEvent[],
  now: Date,
): { primary: PublicFestivalEvent | null; next: PublicFestivalEvent[] } {
  const candidates = events
    .map((event) => ({ event, status: getEventDisplayStatus(event, now) }))
    .filter(({ status }) => status.manual !== "cancelled" && status.computed !== "completed");
  const byEffectiveStart = (
    first: (typeof candidates)[number],
    second: (typeof candidates)[number],
  ) => Date.parse(first.status.effectiveStartsAt) - Date.parse(second.status.effectiveStartsAt);
  const live = candidates
    .filter(({ status }) => status.computed === "live")
    .sort(byEffectiveStart);
  const upcoming = candidates
    .filter(({ status }) => status.computed === "upcoming")
    .sort(byEffectiveStart);
  const primary = live[0]?.event ?? upcoming[0]?.event ?? null;

  return {
    primary,
    next: candidates
      .filter(({ event }) => event.id !== primary?.id)
      .sort(byEffectiveStart)
      .slice(0, 2)
      .map(({ event }) => event),
  };
}
