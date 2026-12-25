import type {
  AlumniProfile,
  EventResult,
  Festival,
  FestivalEvent,
  PublicAlumniProfile,
  PublicEventResult,
  PublicFestival,
  PublicFestivalEvent,
  PublicTeamSet,
  TeamSet,
} from "@/lib/types";

export function toPublicEvent(event: FestivalEvent): PublicFestivalEvent {
  const { payment, updatedBy, ...publicEvent } = event;

  return {
    ...publicEvent,
    payment: payment ? { amountInr: payment.amountInr } : null,
    updatedByName: updatedBy.name,
  };
}

export function toPublicFestival(festival: Festival): PublicFestival {
  const { updatedBy, ...publicFestival } = festival;

  return {
    ...publicFestival,
    updatedByName: updatedBy.name,
  };
}

export function toPublicTeamSet(teamSet: TeamSet): PublicTeamSet {
  return {
    eventId: teamSet.eventId,
    teams: teamSet.teams.map((team) => ({
      name: team.name,
      members: team.members.map(({ name, year }) => ({ name, year })),
    })),
    publishedAt: teamSet.publishedAt,
  } satisfies PublicTeamSet;
}

export function toPublicEventResult(result: EventResult): PublicEventResult {
  const { updatedBy, ...publicResult } = result;
  return { ...publicResult, updatedByName: updatedBy.name };
}

export function toPublicAlumniProfile(
  profile: AlumniProfile,
): PublicAlumniProfile {
  const { id, name, batch, org, linkedinUrl, canHelpWith } = profile;
  return { id, name, batch, org, linkedinUrl, canHelpWith };
}
