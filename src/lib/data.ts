import {
  coreTeam,
  freshersGuide,
  pastMoments,
  semesterCalendar,
} from "@/lib/mock-data";

export { publicReads } from "@/lib/public-reads";
export type { PublicReadsNext } from "@/lib/types";
export { coreTeam, pastMoments, semesterCalendar };

export async function getFreshersGuide() {
  return freshersGuide;
}
