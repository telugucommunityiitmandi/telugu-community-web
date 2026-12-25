import type { AcademicYear } from "@/lib/types";

export interface DraftPlayer {
  userId: string;
  name: string;
  year: AcademicYear;
  skill: number | null;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Group by (year, skill desc), shuffle within groups, then ONE continuous snake across teams. */
export function snakeDraft(players: DraftPlayer[], teamCount: number, seed: number): DraftPlayer[][] {
  const random = mulberry32(seed);
  const order: AcademicYear[] = ["Y1", "Y2", "Y3", "Y4", "PG"];
  const queue: DraftPlayer[] = [];
  for (const year of order) {
    for (const skill of [3, 2, 1, null]) {
      const group = players.filter((p) => p.year === year && p.skill === skill);
      for (let i = group.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        const a = group[i];
        const b = group[j];
        if (a && b) {
          group[i] = b;
          group[j] = a;
        }
      }
      queue.push(...group);
    }
  }
  const result: DraftPlayer[][] = Array.from({ length: teamCount }, () => []);
  queue.forEach((player, i) => {
    const pass = Math.floor(i / teamCount);
    const pos = i % teamCount;
    result[pass % 2 === 0 ? pos : teamCount - 1 - pos]?.push(player);
  });
  return result;
}
