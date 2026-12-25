import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { randomInt } from "node:crypto";
import { user } from "@/db/auth-schema";
import { registrations, resultPlacements, results, teamMembers, teamSets, teams } from "@/db/schema";
import { withTx } from "@/db/tx";
import type { ActionResult, ActorRef } from "@/lib/types";
import { writeAudit } from "@/server/audit";
import { fail, lockEvent, ok, seatsTakenWhere } from "@/server/event-sql";
import { snakeDraft } from "@/server/services/admin/draft";

/** Server-authoritative year-balanced snake draft; the stored seed reproduces it. */
export async function generateTeams(
  actor: ActorRef,
  input: { eventId: string; teamCount: number; seed?: number | undefined; confirmReplace?: boolean | undefined },
): Promise<ActionResult<{ seed: number; teams: number }>> {
  return withTx(async (tx): Promise<ActionResult<{ seed: number; teams: number }>> => {
    const ev = await lockEvent(tx, input.eventId);
    if (!ev || ev.deleted) return fail("not_found", "Event not found.");
    if (ev.mode !== "core_teams") return fail("validation", "Only core-team events can be drafted.");
    const set = (await tx.select({ published: teamSets.published }).from(teamSets).where(eq(teamSets.eventId, ev.id)))[0];
    if (set?.published && !input.confirmReplace) return fail("conflict", "Teams are already published. Confirm to replace them.");

    const players = await tx
      .select({ userId: registrations.userId, name: registrations.userName, year: registrations.year, skill: registrations.skill })
      .from(registrations)
      .where(seatsTakenWhere(ev.id, ev.seatHoldHours))
      .orderBy(registrations.userId);
    if (players.length < input.teamCount) return fail("validation", "Fewer players than teams.");

    const seed = input.seed ?? randomInt(1, 2 ** 31);
    const drafted = snakeDraft(players, input.teamCount, seed);

    await tx.delete(teams).where(and(eq(teams.eventId, ev.id), eq(teams.kind, "core")));
    for (const [index, members] of drafted.entries()) {
      const name = `Team ${index + 1}`;
      const row = (await tx.insert(teams).values({ eventId: ev.id, name, nameKey: name.toLowerCase(), kind: "core" }).returning({ id: teams.id }))[0];
      if (!row) throw new Error("team insert failed");
      if (members.length > 0) {
        await tx.insert(teamMembers).values(
          members.map((m) => ({ teamId: row.id, eventId: ev.id, userId: m.userId, name: m.name, year: m.year, skill: m.skill })),
        );
      }
    }
    const meta = { seed, generatedAt: new Date(), generatedById: actor.id, generatedByName: actor.name, published: false, publishedAt: null };
    await tx.insert(teamSets).values({ eventId: ev.id, ...meta }).onConflictDoUpdate({ target: teamSets.eventId, set: meta });
    await writeAudit(tx, actor, [{ entity: "team", entityId: ev.id, action: "generate", newValue: `teams=${input.teamCount} seed=${seed}` }]);
    return ok({ seed, teams: input.teamCount });
  });
}

export async function moveTeamMember(
  actor: ActorRef,
  input: { eventId: string; userId: string; toTeamId: string },
): Promise<ActionResult<{ eventId: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ eventId: string }>> => {
    const ev = await lockEvent(tx, input.eventId);
    if (!ev) return fail("not_found", "Event not found.");
    const target = (await tx.select({ name: teams.name }).from(teams)
      .where(and(eq(teams.id, input.toTeamId), eq(teams.eventId, ev.id), eq(teams.kind, "core"))))[0];
    if (!target) return fail("not_found", "Team not found.");
    const moved = await tx.update(teamMembers).set({ teamId: input.toTeamId })
      .where(and(eq(teamMembers.eventId, ev.id), eq(teamMembers.userId, input.userId), isNull(teamMembers.removedAt)))
      .returning({ name: teamMembers.name });
    if (!moved[0]) return fail("not_found", "Player not found.");
    await writeAudit(tx, actor, [{ entity: "team", entityId: ev.id, entityLabel: moved[0].name, action: "update", field: "team", newValue: target.name }]);
    return ok({ eventId: ev.id });
  });
}

export async function publishTeams(actor: ActorRef, eventId: string, published: boolean): Promise<ActionResult<{ eventId: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ eventId: string }>> => {
    const ev = await lockEvent(tx, eventId);
    if (!ev) return fail("not_found", "Event not found.");
    const meta = { published, publishedAt: published ? new Date() : null };
    await tx.insert(teamSets).values({ eventId, ...meta }).onConflictDoUpdate({ target: teamSets.eventId, set: meta });
    await writeAudit(tx, actor, [{ entity: "team", entityId: eventId, action: published ? "publish" : "unpublish" }]);
    return ok({ eventId });
  });
}

/** Self teams: the captain's registration moves to the new captain. */
export async function reassignCaptain(actor: ActorRef, teamId: string, userId: string): Promise<ActionResult<{ eventId: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ eventId: string }>> => {
    const found = (await tx.select({ eventId: teams.eventId }).from(teams).where(and(eq(teams.id, teamId), eq(teams.kind, "self"))))[0];
    if (!found) return fail("not_found", "Team not found.");
    await lockEvent(tx, found.eventId);
    const member = (await tx.select().from(teamMembers)
      .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId), isNull(teamMembers.removedAt))))[0];
    if (!member) return fail("not_found", "That person is not on the team.");
    const account = (await tx.select({ email: user.email }).from(user).where(eq(user.id, userId)))[0];
    if (!account) return fail("not_found", "Account not found.");
    await tx.update(teams).set({ captainUserId: userId }).where(eq(teams.id, teamId));
    await tx.update(registrations)
      .set({ userId, userName: member.name, userEmail: account.email, year: member.year })
      .where(and(eq(registrations.teamId, teamId), eq(registrations.status, "active")));
    await writeAudit(tx, actor, [{ entity: "team", entityId: teamId, action: "update", field: "captain", newValue: member.name }]);
    return ok({ eventId: found.eventId });
  });
}

export async function adminRemoveMember(actor: ActorRef, teamId: string, userId: string): Promise<ActionResult<{ eventId: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ eventId: string }>> => {
    const team = (await tx.select({ eventId: teams.eventId, captain: teams.captainUserId }).from(teams).where(eq(teams.id, teamId)))[0];
    if (!team) return fail("not_found", "Team not found.");
    await lockEvent(tx, team.eventId);
    if (team.captain === userId) return fail("validation", "Reassign the captain first.");
    const removed = await tx.update(teamMembers).set({ removedAt: new Date() })
      .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId), isNull(teamMembers.removedAt)))
      .returning({ name: teamMembers.name });
    if (!removed[0]) return fail("not_found", "Member not found.");
    await writeAudit(tx, actor, [{ entity: "team", entityId: teamId, entityLabel: removed[0].name, action: "update", field: "member", newValue: "removed" }]);
    return ok({ eventId: team.eventId });
  });
}

export async function saveResult(
  actor: ActorRef,
  input: {
    eventId: string;
    published: boolean;
    summary?: { en: string; te?: string | undefined } | null | undefined;
    placements: { rank: number; label: string; score: string | null }[];
  },
): Promise<ActionResult<{ eventId: string }>> {
  return withTx(async (tx): Promise<ActionResult<{ eventId: string }>> => {
    const ev = await lockEvent(tx, input.eventId);
    if (!ev) return fail("not_found", "Event not found.");
    const meta = {
      published: input.published,
      summaryEn: input.summary?.en ?? null,
      summaryTe: input.summary?.te || null,
      updatedAt: new Date(),
      updatedById: actor.id,
      updatedByName: actor.name,
      updatedByRole: actor.role,
    };
    await tx.insert(results).values({ eventId: ev.id, ...meta }).onConflictDoUpdate({ target: results.eventId, set: meta });
    await tx.delete(resultPlacements).where(eq(resultPlacements.eventId, ev.id));
    if (input.placements.length > 0) {
      await tx.insert(resultPlacements).values(input.placements.map((p) => ({ eventId: ev.id, ...p })));
    }
    await writeAudit(tx, actor, [
      { entity: "result", entityId: ev.id, action: input.published ? "publish" : "update", newValue: input.placements.map((p) => `${p.rank}. ${p.label}`).join("; ") },
    ]);
    return ok({ eventId: ev.id });
  });
}
