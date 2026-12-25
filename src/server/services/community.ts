import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { communityMembers, festivals, volunteerSignups } from "@/db/schema";
import { withTx } from "@/db/tx";
import type { ActionContext, ActionResult, VolunteerArea } from "@/lib/types";
import { asStudent, fail, ok, type Tx } from "@/server/event-sql";

export interface MyCommunityState {
  community: { joined: boolean };
  volunteering: { festivalId: string; area: VolunteerArea }[];
}

export async function joinCommunity(ctx: ActionContext): Promise<ActionResult<{ joined: true }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can join the community list.");
  await withTx(async (tx) => {
    await tx
      .insert(communityMembers)
      .values({ userId: s.id })
      .onConflictDoUpdate({
        target: communityMembers.userId,
        set: { leftAt: null, joinedAt: sql`now()` },
        setWhere: sql`${communityMembers.leftAt} is not null`,
      });
  });
  return ok({ joined: true as const });
}

export async function leaveCommunity(ctx: ActionContext): Promise<ActionResult<{ joined: false }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can do this.");
  await withTx(async (tx) => {
    await tx
      .update(communityMembers)
      .set({ leftAt: sql`now()` })
      .where(and(eq(communityMembers.userId, s.id), isNull(communityMembers.leftAt)));
  });
  return ok({ joined: false as const });
}

/** Window check with the DATABASE clock. Returns null when the festival does not exist. */
async function volunteerWindowOpen(tx: Tx, festivalId: string): Promise<boolean | null> {
  const rows = await tx
    .select({
      open: sql<boolean>`coalesce(
        ${festivals.deletedAt} is null
        and case ${festivals.volunteerOverride}
              when 'open' then true
              when 'closed' then false
              else (${festivals.volunteerOpensAt} <= now() and now() < ${festivals.volunteerClosesAt})
            end,
        false)`,
    })
    .from(festivals)
    .where(eq(festivals.id, festivalId))
    .limit(1);
  return rows[0] ? rows[0].open : null;
}

export async function volunteerSignup(
  ctx: ActionContext,
  input: { festivalId: string; area: VolunteerArea },
): Promise<ActionResult<{ area: VolunteerArea }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can volunteer.");

  return withTx(async (tx): Promise<ActionResult<{ area: VolunteerArea }>> => {
    const open = await volunteerWindowOpen(tx, input.festivalId);
    if (open === null) return fail("not_found", "Festival not found.");
    if (!open) return fail("closed", "Volunteer sign-up is not open for this festival.");
    await tx
      .insert(volunteerSignups)
      .values({ festivalId: input.festivalId, userId: s.id, userName: s.name, userEmail: s.email, area: input.area })
      .onConflictDoUpdate({
        target: [volunteerSignups.festivalId, volunteerSignups.userId],
        targetWhere: sql`${volunteerSignups.withdrawnAt} is null`,
        set: { area: input.area },
      });
    return ok({ area: input.area });
  });
}

export async function volunteerWithdraw(
  ctx: ActionContext,
  input: { festivalId: string },
): Promise<ActionResult<{ withdrawn: true }>> {
  const s = asStudent(ctx);
  if (!s) return fail("forbidden", "Only students can do this.");

  return withTx(async (tx): Promise<ActionResult<{ withdrawn: true }>> => {
    const open = await volunteerWindowOpen(tx, input.festivalId);
    if (open === null) return fail("not_found", "Festival not found.");
    if (!open) return fail("closed", "The volunteer window has closed. Please contact the committee.");
    await tx
      .update(volunteerSignups)
      .set({ withdrawnAt: sql`now()` })
      .where(
        and(
          eq(volunteerSignups.festivalId, input.festivalId),
          eq(volunteerSignups.userId, s.id),
          isNull(volunteerSignups.withdrawnAt),
        ),
      );
    return ok({ withdrawn: true as const });
  });
}

/** The signed-in viewer's OWN state. Never cached. */
export async function loadMyCommunityState(ctx: ActionContext): Promise<ActionResult<MyCommunityState>> {
  const userId = ctx.viewer.id;
  if (!userId) return fail("unauthenticated", "Sign in to continue.");
  const [memberRows, volunteerRows] = await Promise.all([
    db
      .select({ userId: communityMembers.userId })
      .from(communityMembers)
      .where(and(eq(communityMembers.userId, userId), isNull(communityMembers.leftAt)))
      .limit(1),
    db
      .select({ festivalId: volunteerSignups.festivalId, area: volunteerSignups.area })
      .from(volunteerSignups)
      .where(and(eq(volunteerSignups.userId, userId), isNull(volunteerSignups.withdrawnAt))),
  ]);
  return ok({ community: { joined: memberRows.length > 0 }, volunteering: volunteerRows });
}
