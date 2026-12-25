import "server-only";

import { cache } from "react";
import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { db } from "@/db";
import { committeeMembers, studentProfiles } from "@/db/schema";
import { withTx } from "@/db/tx";
import {
  computeYearOfStudy,
  isAllowedInstituteEmail,
  parseInstituteEmail,
  type IdentityProgramme,
} from "@/lib/identity";
import type { Viewer } from "@/lib/types";

const guestViewer: Viewer = {
  id: null,
  role: "guest",
  name: "Guest",
  email: null,
  year: null,
};

export const getViewer = cache(async (): Promise<Viewer> => {
  const sessionData = await auth.api.getSession({ headers: await headers() });
  if (!sessionData) return guestViewer;

  const { user: authenticatedUser } = sessionData;
  if (!isAllowedInstituteEmail(authenticatedUser.email)) return guestViewer;

  const parsedIdentity = parseInstituteEmail(authenticatedUser.email);
  await withTx(async (tx) => {
    await tx
      .insert(studentProfiles)
      .values({
        userId: authenticatedUser.id,
        rollNumber: parsedIdentity?.rollNumber ?? null,
        admissionYear: parsedIdentity?.admissionYear ?? null,
        programme: parsedIdentity?.programme ?? "unknown",
        yearSource: "parsed",
      })
      .onConflictDoNothing({ target: studentProfiles.userId });
  });

  const [profile] = await db
    .select({
      admissionYear: studentProfiles.admissionYear,
      programme: studentProfiles.programme,
    })
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, authenticatedUser.id))
    .limit(1);

  if (!profile) {
    throw new Error("Authenticated user is missing a student profile.");
  }

  const normalizedEmail = authenticatedUser.email.trim().toLowerCase();
  const [committeeMember] = await db
    .select({ role: committeeMembers.role })
    .from(committeeMembers)
    .where(and(
      eq(sql`lower(${committeeMembers.email})`, normalizedEmail),
      eq(committeeMembers.active, true),
    ))
    .limit(1);

  const role = committeeMember?.role ?? "student";
  const programme: IdentityProgramme = profile.programme;
  return {
    id: authenticatedUser.id,
    role,
    name: authenticatedUser.name,
    email: authenticatedUser.email,
    year: computeYearOfStudy(
      profile.admissionYear,
      programme,
      new Date(),
    ),
  };
});
