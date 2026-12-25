import { demoSeed } from "../src/lib/mock-data";
import { committeeMembers, terms } from "../src/db/schema";
import { createDatabase, directDatabaseUrl } from "./_db";

type CommitteeInput = { email: string; name: string; role: "admin" | "advisor" };

function argumentsForSeed(argv: string[]): { members: CommitteeInput[]; yes: boolean } {
  const members: CommitteeInput[] = [];
  let yes = false;
  for (let index = 0; index < argv.length; index += 1) {
    const option = argv[index];
    if (option === "--yes") {
      yes = true;
      continue;
    }
    if (option !== "--admin" && option !== "--advisor") {
      throw new Error(`Unknown argument: ${option}`);
    }
    const value = argv[index + 1];
    if (!value) throw new Error(`Expected email=Display Name after ${option}.`);
    index += 1;
    const separator = value.indexOf("=");
    const email = value.slice(0, separator).trim();
    const name = value.slice(separator + 1).trim();
    if (separator <= 0 || !name) {
      throw new Error(`Expected email=Display Name after ${option}.`);
    }
    members.push({
      email,
      name,
      role: option === "--admin" ? "admin" : "advisor",
    });
  }
  return { members, yes };
}

function validateMember(member: CommitteeInput): void {
  if (!/^[^\s@]+@(?:students\.)?iitmandi\.ac\.in$/i.test(member.email)) {
    throw new Error(`Committee email is outside the IIT Mandi domains: ${member.email}`);
  }
}

async function main(): Promise<void> {
  const { members, yes } = argumentsForSeed(process.argv.slice(2));
  const admins = members.filter((member) => member.role === "admin");
  if (admins.length < 2) throw new Error("Provide at least two --admin email=Display Name arguments.");
  if (!members.some((member) => member.role === "advisor")) {
    console.warn("WARNING: no --advisor was provided.");
  }
  members.forEach(validateMember);

  const emailKeys = members.map((member) => member.email.toLowerCase());
  if (new Set(emailKeys).size !== emailKeys.length) {
    throw new Error("Each committee email must be provided only once.");
  }

  const url = directDatabaseUrl();
  const host = new URL(url).hostname;
  console.log(`Direct database host: ${host}`);
  if (host !== process.env.DEV_DB_HOST && !yes) {
    throw new Error("This is not DEV_DB_HOST. Review the target and rerun with --yes to continue.");
  }

  const { db, pool } = createDatabase(url);
  try {
    await db.transaction(async (tx) => {
      for (const member of members) {
        await tx
          .insert(committeeMembers)
          .values({
            name: member.name,
            email: member.email,
            emailKey: member.email.toLowerCase(),
            role: member.role,
            active: true,
          })
          .onConflictDoUpdate({
            target: committeeMembers.emailKey,
            set: { name: member.name, email: member.email, role: member.role, active: true },
          });
      }

      // Confirm against the academic calendar before deployment.
      for (const term of demoSeed.terms) {
        await tx
          .insert(terms)
          .values({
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
          });
      }
    });
  } finally {
    await pool.end();
  }
  console.log("Admin committee accounts and initial terms are seeded.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Admin seed failed.");
  process.exitCode = 1;
});
