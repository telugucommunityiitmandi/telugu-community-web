import { createHash, randomInt } from "node:crypto";
import { demoSeed } from "../src/lib/mock-data";
import {
  alumniProfiles,
  communityMembers,
  committeeMembers,
  complaintSubmitters,
  complaints,
  events,
  festivals,
  registrations,
  resultPlacements,
  results,
  teamMembers,
  teamSets,
  teams,
  terms,
  volunteerSignups,
} from "../src/db/schema";
import { user } from "../src/db/auth-schema";
import { assertDevDatabase, createDatabase } from "./_db";

const joinCodeAlphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const ids = new Map<string, string>();

function uuidFor(table: string, slug: string): string {
  const key = `${table}:${slug}`;
  const existing = ids.get(key);
  if (existing) return existing;
  const namespace = Buffer.from("6ba7b8119dad11d180b400c04fd430c8", "hex");
  const bytes = createHash("sha1").update(namespace).update(key).digest().subarray(0, 16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  ids.set(key, id);
  return id;
}

function randomCode(length: number): string {
  return Array.from({ length }, () => joinCodeAlphabet[randomInt(joinCodeAlphabet.length)] ?? "").join("");
}

async function seedRow(label: string, insert: () => Promise<unknown>): Promise<void> {
  try {
    await insert();
  } catch (error) {
    const reason = error instanceof Error ? error.message : "database constraint rejected the row";
    throw new Error(`Mock row ${label} failed: ${reason}`);
  }
}

function validateMockRows(withLiveDemo: boolean): void {
  for (const event of demoSeed.events) {
    if (!withLiveDemo && event.id === "demo-live-checkin") continue;
    if (
      event.registration.mode === "external" &&
      event.payment !== null
    ) {
      throw new Error(`Mock event ${event.id} violates the external-registration payment constraint.`);
    }
  }
  for (const registration of demoSeed.registrations) {
    if (
      registration.payment !== null &&
      (registration.payment.status === "pending_verification" || registration.payment.status === "verified") &&
      registration.payment.utr === null
    ) {
      throw new Error(
        `Mock registration ${registration.id} violates registrations_submitted_needs_utr (missing UTR).`,
      );
    }
  }
}

function collectUsers(): Array<{ id: string; name: string; email: string }> {
  const users = new Map<string, { id: string; name: string; email: string }>();
  const add = (record: { id: string; name: string; email: string }) => {
    users.set(record.id, record);
  };
  for (const viewer of demoSeed.demoStudents) {
    if (viewer.id !== null && viewer.email !== null) {
      add({ id: viewer.id, name: viewer.name, email: viewer.email });
    }
  }
  for (const registration of demoSeed.registrations) {
    add({ id: registration.userId, name: registration.userName, email: registration.userEmail });
  }
  for (const signup of demoSeed.volunteers) {
    add({ id: signup.userId, name: signup.userName, email: signup.userEmail });
  }
  for (const member of demoSeed.communityMembers) {
    add({
      id: member.userId,
      name: `Demo Community Member ${member.userId.split("-").pop() ?? "Member"}`,
      email: `${member.userId}@students.iitmandi.ac.in`,
    });
  }
  for (const complaint of demoSeed.complaints) {
    if (complaint.channel === "confidential") {
      add({
        id: complaint.submittedBy.userId,
        name: complaint.submittedBy.name,
        email: complaint.submittedBy.email,
      });
    }
  }
  for (const member of demoSeed.committee) {
    add({ id: member.id, name: member.name, email: member.email });
  }
  return [...users.values()];
}

async function main(): Promise<void> {
  const withLiveDemo = process.argv.includes("--with-live-demo");
  const url = assertDevDatabase();
  validateMockRows(withLiveDemo);

  const { db, pool } = createDatabase(url);
  try {
    await db.transaction(async (tx) => {
      const termIds = new Map<string, string>();
      for (const term of demoSeed.terms) {
        let saved: { id: string } | undefined;
        try {
          [saved] = await tx
            .insert(terms)
            .values({
              id: uuidFor("term", term.id),
              label: term.label,
              academicYear: term.academicYear,
              kind: term.kind,
              startsAt: new Date(term.startsAt),
              endsAt: new Date(term.endsAt),
            })
            .onConflictDoUpdate({
              target: [terms.academicYear, terms.kind],
              set: {
                label: term.label,
                startsAt: new Date(term.startsAt),
                endsAt: new Date(term.endsAt),
              },
            })
            .returning({ id: terms.id });
        } catch (error) {
          const reason = error instanceof Error ? error.message : "database constraint rejected the row";
          throw new Error(`Mock row ${term.id} failed: ${reason}`);
        }
        if (!saved) throw new Error(`Term ${term.id} was not saved.`);
        termIds.set(term.id, saved.id);
      }

      for (const festival of demoSeed.festivals) {
        const termId = termIds.get(festival.termId);
        if (!termId) throw new Error(`Mock festival ${festival.id} references an unknown term.`);
        await seedRow(festival.id, () =>
          tx
            .insert(festivals)
            .values({
              id: uuidFor("festival", festival.id),
              slug: festival.slug,
              termId,
              nameEn: festival.name.en,
              nameTe: festival.name.te ?? null,
              taglineEn: festival.tagline?.en ?? null,
              taglineTe: festival.tagline?.te ?? null,
              descriptionEn: festival.description.en,
              descriptionTe: festival.description.te ?? null,
              startsAt: new Date(festival.startsAt),
              endsAt: new Date(festival.endsAt),
              galleryUrl: festival.galleryUrl,
              volunteerOpensAt: new Date(festival.volunteerWindow.opensAt),
              volunteerClosesAt: new Date(festival.volunteerWindow.closesAt),
              volunteerOverride: festival.volunteerWindow.override,
              deletedAt: festival.deletedAt === null ? null : new Date(festival.deletedAt),
              updatedAt: new Date(festival.updatedAt),
              updatedById: festival.updatedBy.id,
              updatedByName: festival.updatedBy.name,
              updatedByRole: festival.updatedBy.role,
            })
            .onConflictDoNothing(),
        );
      }

      const includedEvents = demoSeed.events.filter(
        (event) => withLiveDemo || event.id !== "demo-live-checkin",
      );
      for (const event of includedEvents) {
        const registration = event.registration;
        const windowedRegistration =
          registration.mode === "individual" ||
          registration.mode === "core_teams" ||
          registration.mode === "self_teams"
            ? registration
            : null;
        const selfTeamRegistration =
          registration.mode === "self_teams" ? registration : null;
        await seedRow(event.id, () =>
          tx
            .insert(events)
            .values({
              id: uuidFor("event", event.id),
              festivalId: uuidFor("festival", event.festivalId),
              titleEn: event.title.en,
              titleTe: event.title.te ?? null,
              descriptionEn: event.description.en,
              descriptionTe: event.description.te ?? null,
              category: event.category,
              venueEn: event.venue.en,
              venueTe: event.venue.te ?? null,
              startsAt: new Date(event.startsAt),
              endsAt: new Date(event.endsAt),
              rulesEn: event.rules?.en ?? null,
              rulesTe: event.rules?.te ?? null,
              eligibilityEn: event.eligibility?.en ?? null,
              eligibilityTe: event.eligibility?.te ?? null,
              manualStatus: event.manualStatus,
              statusNoteEn: event.statusNote?.en ?? null,
              statusNoteTe: event.statusNote?.te ?? null,
              overrideStartsAt: event.overrideStartsAt === null ? null : new Date(event.overrideStartsAt),
              overrideEndsAt: event.overrideEndsAt === null ? null : new Date(event.overrideEndsAt),
              registrationMode: registration.mode,
              externalUrl: registration.mode === "external" ? registration.externalUrl : null,
              regOpensAt: windowedRegistration ? new Date(windowedRegistration.opensAt) : null,
              regClosesAt: windowedRegistration ? new Date(windowedRegistration.closesAt) : null,
              regOverride: windowedRegistration ? windowedRegistration.override : "auto",
              maxCapacity: windowedRegistration ? windowedRegistration.maxCapacity : null,
              minTeamSize: selfTeamRegistration ? selfTeamRegistration.minTeamSize : null,
              maxTeamSize: selfTeamRegistration ? selfTeamRegistration.maxTeamSize : null,
              paymentAmountInr: event.payment?.amountInr ?? null,
              payeeName: event.payment?.payeeName ?? null,
              payeeUpiId: event.payment?.payeeUpiId ?? null,
              seatHoldHours: event.payment?.seatHoldHours ?? 24,
              deletedAt: event.deletedAt === null ? null : new Date(event.deletedAt),
              updatedAt: new Date(event.updatedAt),
              updatedById: event.updatedBy.id,
              updatedByName: event.updatedBy.name,
              updatedByRole: event.updatedBy.role,
            })
            .onConflictDoNothing(),
        );
      }

      for (const record of collectUsers()) {
        await seedRow(record.id, () =>
          tx
            .insert(user)
            .values({
              id: record.id,
              name: record.name,
              email: record.email,
              emailVerified: true,
            })
            .onConflictDoNothing(),
        );
      }

      const eventById = new Map(demoSeed.events.map((event) => [event.id, event]));
      const selfTeamRegistrations = demoSeed.registrations.filter(
        (registration) => registration.teamId !== null,
      );
      const teamBySlug = new Map<string, string>();
      for (const [index, registration] of selfTeamRegistrations.entries()) {
        const teamSlug = registration.teamId;
        if (teamSlug === null || teamBySlug.has(teamSlug)) continue;
        const event = eventById.get(registration.eventId);
        if (event?.registration.mode !== "self_teams") {
          throw new Error(`Mock registration ${registration.id} references a non-self-team event.`);
        }
        teamBySlug.set(teamSlug, uuidFor("team", teamSlug));
        const name = `Demo Team ${index + 1}`;
        await seedRow(teamSlug, () =>
          tx
            .insert(teams)
            .values({
              id: uuidFor("team", teamSlug),
              eventId: uuidFor("event", registration.eventId),
              name,
              nameKey: name.toLowerCase(),
              kind: "self",
              captainUserId: registration.userId,
              joinCode: randomCode(6),
              joinCodeLocked: false,
            })
            .onConflictDoNothing(),
        );
      }

      for (const registration of demoSeed.registrations) {
        if (!includedEvents.some((event) => event.id === registration.eventId)) continue;
        const payment = registration.payment;
        let teamId: string | null = null;
        if (registration.teamId !== null) {
          const mappedTeamId = teamBySlug.get(registration.teamId);
          if (!mappedTeamId) {
            throw new Error(`Mock registration ${registration.id} references an unknown team.`);
          }
          teamId = mappedTeamId;
        }
        await seedRow(registration.id, () =>
          tx
            .insert(registrations)
            .values({
              id: uuidFor("registration", registration.id),
              eventId: uuidFor("event", registration.eventId),
              userId: registration.userId,
              userName: registration.userName,
              userEmail: registration.userEmail,
              year: registration.year,
              skill: registration.skill,
              playerRole: registration.playerRole,
              teamId,
              shortCode: randomCode(6),
              status: registration.status,
              createdAt: new Date(registration.createdAt),
              withdrawnAt: registration.withdrawnAt === null ? null : new Date(registration.withdrawnAt),
              withdrawnById: registration.withdrawnBy?.id ?? null,
              withdrawnByName: registration.withdrawnBy?.name ?? null,
              withdrawnByRole: registration.withdrawnBy?.role ?? null,
              paymentStatus: payment?.status ?? "not_required",
              paymentAmountInr: payment?.amountInr ?? null,
              payeeUpiId: payment?.payeeUpiId ?? null,
              utr: payment?.utr ?? null,
              paymentSubmittedAt: payment?.submittedAt === null || payment === null
                ? null
                : new Date(payment.submittedAt),
              paymentVerifiedAt: payment?.verifiedAt === null || payment === null
                ? null
                : new Date(payment.verifiedAt),
              paymentVerifiedById: payment?.verifiedBy?.id ?? null,
              paymentVerifiedByName: payment?.verifiedBy?.name ?? null,
              paymentVerifiedByRole: payment?.verifiedBy?.role ?? null,
              checkedInAt: registration.checkedInAt === null ? null : new Date(registration.checkedInAt),
              checkedInById: registration.checkedInBy?.id ?? null,
              checkedInByName: registration.checkedInBy?.name ?? null,
              checkedInByRole: registration.checkedInBy?.role ?? null,
            })
            .onConflictDoNothing(),
        );
      }

      for (const registration of selfTeamRegistrations) {
        if (!includedEvents.some((event) => event.id === registration.eventId)) continue;
        if (registration.teamId === null) continue;
        const teamSlug = registration.teamId;
        const teamId = teamBySlug.get(teamSlug);
        if (!teamId) throw new Error(`Mock registration ${registration.id} references an unknown team.`);
        await seedRow(`${registration.id} team member`, () =>
          tx
            .insert(teamMembers)
            .values({
              teamId,
              eventId: uuidFor("event", registration.eventId),
              userId: registration.userId,
              name: registration.userName,
              year: registration.year,
              skill: registration.skill,
              joinedAt: new Date(registration.createdAt),
            })
            .onConflictDoNothing(),
        );
      }

      for (const teamSet of demoSeed.teamSets) {
        await seedRow(`${teamSet.eventId} team set`, () =>
          tx
            .insert(teamSets)
            .values({
              eventId: uuidFor("event", teamSet.eventId),
              seed: teamSet.seed,
              generatedAt: teamSet.generatedAt === null ? null : new Date(teamSet.generatedAt),
              generatedById: teamSet.generatedBy?.id ?? null,
              generatedByName: teamSet.generatedBy?.name ?? null,
              published: teamSet.published,
              publishedAt: teamSet.publishedAt === null ? null : new Date(teamSet.publishedAt),
            })
            .onConflictDoNothing(),
        );
      }

      for (const result of demoSeed.results) {
        await seedRow(`${result.eventId} result`, () =>
          tx
            .insert(results)
            .values({
              eventId: uuidFor("event", result.eventId),
              published: result.published,
              summaryEn: result.summary?.en ?? null,
              summaryTe: result.summary?.te ?? null,
              updatedAt: new Date(result.updatedAt),
              updatedById: result.updatedBy.id,
              updatedByName: result.updatedBy.name,
              updatedByRole: result.updatedBy.role,
            })
            .onConflictDoNothing(),
        );
        for (const [index, placement] of result.placements.entries()) {
          await seedRow(`${result.eventId} placement ${index + 1}`, () =>
            tx
              .insert(resultPlacements)
              .values({
                id: uuidFor("placement", `${result.eventId}-${index}`),
                eventId: uuidFor("event", result.eventId),
                rank: placement.rank,
                label: placement.label,
                score: placement.score,
              })
              .onConflictDoNothing(),
          );
        }
      }

      for (const signup of demoSeed.volunteers) {
        await seedRow(signup.id, () =>
          tx
            .insert(volunteerSignups)
            .values({
              id: uuidFor("volunteer", signup.id),
              festivalId: uuidFor("festival", signup.festivalId),
              userId: signup.userId,
              userName: signup.userName,
              userEmail: signup.userEmail,
              area: signup.area,
              createdAt: new Date(signup.createdAt),
              withdrawnAt: signup.withdrawnAt === null ? null : new Date(signup.withdrawnAt),
            })
            .onConflictDoNothing(),
        );
      }

      for (const member of demoSeed.communityMembers) {
        await seedRow(member.userId, () =>
          tx
            .insert(communityMembers)
            .values({
              userId: member.userId,
              joinedAt: new Date(member.joinedAt),
              leftAt: member.leftAt === null ? null : new Date(member.leftAt),
            })
            .onConflictDoNothing(),
        );
      }

      for (const profile of demoSeed.alumni) {
        await seedRow(profile.id, () =>
          tx
            .insert(alumniProfiles)
            .values({
              id: uuidFor("alumni", profile.id),
              name: profile.name,
              batch: profile.batch,
              org: profile.org,
              linkedinUrl: profile.linkedinUrl,
              canHelpWith: profile.canHelpWith,
              status: profile.status,
              submittedAt: new Date(profile.submittedAt),
              consentGivenAt: new Date(profile.consentGivenAt),
            })
            .onConflictDoNothing(),
        );
      }

      for (const complaint of demoSeed.complaints) {
        const caseCodeHash = createHash("sha256").update(randomCode(12)).digest("hex");
        await seedRow(complaint.id, () =>
          tx
            .insert(complaints)
            .values({
              id: uuidFor("complaint", complaint.id),
              channel: complaint.channel,
              target: complaint.target,
              body: complaint.body,
              status: complaint.status,
              route: complaint.route,
              createdAt: complaint.channel === "confidential" ? new Date(complaint.createdAt) : null,
              readAt: complaint.readAt === null ? null : new Date(complaint.readAt),
              readById: complaint.readBy?.id ?? null,
              readByName: complaint.readBy?.name ?? null,
              readByRole: complaint.readBy?.role ?? null,
              caseCodeHash,
            })
            .onConflictDoNothing(),
        );
        if (complaint.channel === "confidential") {
          await seedRow(`${complaint.id} submitter`, () =>
            tx
              .insert(complaintSubmitters)
              .values({
                complaintId: uuidFor("complaint", complaint.id),
                userId: complaint.submittedBy.userId,
                name: complaint.submittedBy.name,
                email: complaint.submittedBy.email,
              })
              .onConflictDoNothing(),
          );
        }
      }

      for (const member of demoSeed.committee) {
        await seedRow(member.id, () =>
          tx
            .insert(committeeMembers)
            .values({
              id: uuidFor("committee", member.id),
              name: member.name,
              email: member.email,
              emailKey: member.email.toLowerCase(),
              role: member.role,
              active: member.active,
              addedAt: new Date(member.addedAt),
              addedById: member.addedBy?.id ?? null,
              addedByName: member.addedBy?.name ?? null,
            })
            .onConflictDoNothing(),
        );
      }
    });
  } finally {
    await pool.end();
  }
  console.log("Fictional DEV seed completed; no audit rows were inserted.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "DEV seed failed.");
  process.exitCode = 1;
});
