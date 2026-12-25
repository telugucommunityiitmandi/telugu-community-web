"use client";

import { useDemoState, useHydrated } from "@/lib/demo/store";
import { toPublicEvent, toPublicFestival } from "@/lib/public";
import { isDemoMode } from "@/lib/demo-mode";
import type { PublicCatalog } from "@/lib/types";

export function useLiveCatalog(initial: PublicCatalog): PublicCatalog {
  const state = useDemoState();
  const hydrated = useHydrated();

  if (!isDemoMode || !hydrated) return initial;

  const festivalsById = new Map(state.festivals.map((festival) => [festival.id, festival]));
  const eventsById = new Map(state.events.map((event) => [event.id, event]));
  const festivalIds = new Set(initial.festivals.map((festival) => festival.id));
  const eventIds = new Set(initial.events.map((event) => event.id));
  const festivals = initial.festivals.flatMap((festival) => {
    const stored = festivalsById.get(festival.id);
    if (!stored) return [festival];
    return stored.deletedAt === null ? [toPublicFestival(stored)] : [];
  });
  const events = initial.events.flatMap((event) => {
    const stored = eventsById.get(event.id);
    if (!stored) return [event];
    return stored.deletedAt === null ? [toPublicEvent(stored)] : [];
  });
  festivals.push(
    ...state.festivals
      .filter((festival) => !festivalIds.has(festival.id) && festival.deletedAt === null)
      .map(toPublicFestival),
  );
  events.push(
    ...state.events
      .filter((event) => !eventIds.has(event.id) && event.deletedAt === null)
      .map(toPublicEvent),
  );
  const termsById = new Map(state.terms.map((term) => [term.id, term]));
  const terms = initial.terms.map((term) => termsById.get(term.id) ?? term);
  terms.push(...state.terms.filter((term) => !initial.terms.some((initialTerm) => initialTerm.id === term.id)));

  return {
    terms,
    festivals,
    events,
  };
}
