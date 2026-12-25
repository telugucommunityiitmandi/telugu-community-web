import {
  coreTeam,
  freshersGuide,
  pastMoments,
  semesterCalendar,
  upcomingEvents,
} from "@/lib/mock-data";

export async function getUpcomingEvents() {
  return upcomingEvents;
}

export async function getPastMoments() {
  return pastMoments;
}

export async function getSemesterCalendar() {
  return semesterCalendar;
}

export async function getFreshersGuide() {
  return freshersGuide;
}

export async function getCoreTeam() {
  return coreTeam;
}
