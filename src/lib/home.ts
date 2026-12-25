import "server-only";

import { publicReads } from "@/lib/public-reads";
import type { PublicFestival } from "@/lib/public-types";

export async function getFeaturedCandidates() {
  return publicReads.getFeaturedCandidates();
}

export async function getArchiveMoments(): Promise<PublicFestival[]> {
  const [terms, festivals, defaultTermId] = await Promise.all([
    publicReads.getTerms(),
    publicReads.getFestivals(),
    publicReads.getDefaultTermId(),
  ]);
  const knownTermIds = new Set(terms.map((term) => term.id));

  return festivals
    .filter(
      (festival) =>
        festival.deletedAt === null
        && knownTermIds.has(festival.termId)
        && festival.termId !== defaultTermId,
    )
    .sort(
      (first, second) =>
        Date.parse(second.startsAt) - Date.parse(first.startsAt),
    )
    .slice(0, 4);
}
