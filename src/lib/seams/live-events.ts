"use client";

import { useDemoState, useHydrated } from "@/lib/demo/store";
import { toPublicEvent } from "@/lib/public";
import type { PublicFestivalEvent } from "@/lib/public-types";
import { isDemo } from "@/lib/seams/viewer";

export function useLiveEvents(candidates: PublicFestivalEvent[]): PublicFestivalEvent[] {
  const state = useDemoState();
  const hydrated = useHydrated();

  if (!isDemo || !hydrated) return candidates;

  const storedEvents = new Map(state.events.map((event) => [event.id, event]));
  const candidateIds = new Set(candidates.map((event) => event.id));
  const merged = candidates.flatMap((candidate) => {
    const stored = storedEvents.get(candidate.id);
    if (!stored) return [candidate];
    if (stored.deletedAt !== null) return [];
    return [toPublicEvent(stored)];
  });

  for (const event of state.events) {
    if (!candidateIds.has(event.id) && event.deletedAt === null) {
      merged.push(toPublicEvent(event));
    }
  }
  return merged;
}
