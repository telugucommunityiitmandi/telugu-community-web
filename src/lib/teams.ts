import type {
  AcademicYear,
  Registration,
  SkillLevel,
  Team,
  TeamBalanceRow,
  TeamMember,
} from '@/lib/types';

const yearOrder: readonly AcademicYear[] = ['Y1', 'Y2', 'Y3', 'Y4', 'PG'];
const skills: readonly (SkillLevel | null)[] = [3, 2, 1, null];

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(values: T[], random: () => number): T[] {
  for (let index = values.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [values[index], values[swapIndex]] = [values[swapIndex], values[index]];
  }
  return values;
}

export function draftTeams(
  registrations: readonly Registration[],
  teamCount: number,
  seed: number,
): Team[] {
  if (!Number.isInteger(teamCount) || teamCount < 1) {
    throw new RangeError('Team count must be a positive integer.');
  }

  const random = mulberry32(seed);
  const active = registrations.filter((registration) => registration.status === 'active');
  const groups = yearOrder.flatMap((year) =>
    skills.map((skill) => ({
      year,
      skill,
      members: shuffle(
        active.filter((registration) => registration.year === year && registration.skill === skill),
        random,
      ),
    })),
  );
  const ordered = groups.flatMap((group) => group.members);
  const teams: Team[] = Array.from({ length: teamCount }, (_, index) => ({
    id: `draft-team-${index + 1}`,
    eventId: active[0]?.eventId ?? '',
    name: `Team ${index + 1}`,
    kind: 'core',
    captainUserId: null,
    joinCode: null,
    joinCodeLocked: false,
    members: [],
  }));

  let teamIndex = 0;
  let direction = 1;
  for (const registration of ordered) {
    const member: TeamMember = {
      userId: registration.userId,
      name: registration.userName,
      year: registration.year,
      skill: registration.skill,
      joinedAt: registration.createdAt,
    };
    teams[teamIndex].members.push(member);

    if (teamCount > 1) {
      if (direction === 1) {
        if (teamIndex === teamCount - 1) direction = -1;
        else teamIndex += 1;
      } else if (teamIndex === 0) {
        direction = 1;
      } else {
        teamIndex -= 1;
      }
    }
  }
  return teams;
}

export function balanceReport(teams: readonly Team[]): TeamBalanceRow[] {
  return teams.map((team) => {
    const yearCounts: Record<AcademicYear, number> = {
      Y1: 0,
      Y2: 0,
      Y3: 0,
      Y4: 0,
      PG: 0,
    };
    let skillSum = 0;
    for (const member of team.members) {
      yearCounts[member.year] += 1;
      skillSum += member.skill ?? 0;
    }
    return { teamId: team.id, teamName: team.name, yearCounts, skillSum };
  });
}
