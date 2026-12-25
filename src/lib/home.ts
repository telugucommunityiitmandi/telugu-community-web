import "server-only";

import { getEvents, getFestivals, getTerms } from "@/lib/data";
import type { PublicFestival, PublicFestivalEvent } from "@/lib/public-types";
import { toPublicEvent, toPublicFestival } from "@/lib/public";
import { getCurrentTerm, getEffectiveTimes } from "@/lib/time";

export async function getFeaturedCandidates(
  now: Date,
): Promise<PublicFestivalEvent[]> {
  const cutoff = now.getTime() - 12 * 60 * 60 * 1000;
  const events = (await getEvents({ includeDeleted: false }))
    .filter((event) => event.deletedAt === null)
    .map(toPublicEvent);
  const byEffectiveStart = (
    first: PublicFestivalEvent,
    second: PublicFestivalEvent,
  ) =>
    Date.parse(getEffectiveTimes(first).startsAt)
    - Date.parse(getEffectiveTimes(second).startsAt);
  const recent = events
    .filter((event) => Date.parse(getEffectiveTimes(event).endsAt) > cutoff)
    .sort(byEffectiveStart);
  const candidates = recent.slice(0, 6);

  if (candidates.length < 3) {
    const candidateIds = new Set(candidates.map((event) => event.id));
    const past = events
      .filter(
        (event) =>
          !candidateIds.has(event.id)
          && Date.parse(getEffectiveTimes(event).endsAt) <= cutoff,
      )
      .sort(
        (first, second) =>
          Date.parse(getEffectiveTimes(second).endsAt)
          - Date.parse(getEffectiveTimes(first).endsAt),
      );

    candidates.push(...past.slice(0, 3 - candidates.length));
  }

  return candidates.sort(byEffectiveStart);
}

export async function getArchiveMoments(
  now: Date,
): Promise<PublicFestival[]> {
  const [terms, festivals] = await Promise.all([getTerms(), getFestivals()]);
  const currentTerm = getCurrentTerm(terms, now);

  return festivals
    .filter(
      (festival) =>
        festival.deletedAt === null && festival.termId !== currentTerm?.id,
    )
    .sort(
      (first, second) =>
        Date.parse(second.startsAt) - Date.parse(first.startsAt),
    )
    .slice(0, 4)
    .map(toPublicFestival);
}
