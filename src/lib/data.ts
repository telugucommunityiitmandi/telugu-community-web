import {
  coreTeam,
  freshersGuide,
  pastMoments,
  semesterCalendar,
} from "@/config/content";

export { publicReads } from "@/lib/public-reads";
export type { PublicReadsNext } from "@/lib/types";
export { coreTeam, pastMoments, semesterCalendar };

export async function getFreshersGuide() {
  return freshersGuide;
}
