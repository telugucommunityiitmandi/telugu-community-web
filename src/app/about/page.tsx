import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import FacultyAdvisorCard from "@/components/about/FacultyAdvisorCard";
import { site } from "@/config/site";
import { coreTeam, publicReads } from "@/lib/data";
import type { CoreTeamProfile } from "@/lib/types";

const cohorts: readonly CoreTeamProfile["cohort"][] = [
  "4th Year",
  "3rd Year",
  "2nd Year",
  "1st Year",
];

const cohortCaptions: Record<CoreTeamProfile["cohort"], string> = {
  "4th Year": "Organizes and runs campus events",
  "3rd Year": "Assists with events and community work",
  "2nd Year": "Assists with events and community work",
  "1st Year": "Assists with events and community work",
};

function cohortMonogram(cohort: CoreTeamProfile["cohort"]) {
  return `${cohort.charAt(0)}Y`;
}

function TeamCard({ member }: { member: CoreTeamProfile }) {
  return (
    <SurfaceCard as="article" className="min-h-32">
      <div className="mb-4 flex items-center gap-3">
        <span
          aria-hidden="true"
          className="serif flex size-10 shrink-0 items-center justify-center border border-border bg-surface text-sm font-semibold text-accent"
        >
          {cohortMonogram(member.cohort)}
        </span>
        <h3 className="serif text-lg font-semibold leading-tight">{member.name}</h3>
      </div>
      <p className="cm text-sm leading-5">{member.branch ?? "Branch to be added"}</p>
    </SurfaceCard>
  );
}

export default async function AboutPage() {
  const advisor = await publicReads.getFacultyAdvisor();

  return (
    <main>
      <section className="bg-bg px-5 pb-8 pt-12 sm:px-8 sm:pt-16 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <PageHeader
            eyebrow="Our story"
            title="A little piece of home, made together."
            description="Meet the students and faculty who help Telugu traditions and campus life come together at IIT Mandi."
            actions={
              <nav aria-label="About page sections" className="flex flex-wrap gap-3">
                {[
                  ["Our Story", "#story"],
                  ["Core Team", "#team"],
                  ["Contact", "#contact"],
                ].map(([label, href]) => (
                  <Link className="btn bo px-4 py-2.5 text-sm" href={href} key={href}>
                    {label}
                  </Link>
                ))}
              </nav>
            }
          />
        </div>
      </section>

      <section id="story" className="scroll-mt-24 bg-bg px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_0.72fr] lg:gap-20">
          <div>
            <p className="eb">Our story</p>
            <h2 className="serif mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
              Traditions travel with us. So does the feeling of belonging.
            </h2>
            <div className="cm mt-6 max-w-2xl space-y-5 text-base leading-7">
              <p>
                {site.name} at IIT Mandi is a student-run collective
                bringing together students from Telangana and Andhra Pradesh.
                In Kamand Valley, roughly 1,800 km from home for many of us,
                familiar festivals and familiar faces make a big campus feel a
                little closer.
              </p>
              <p>
                We celebrate Sankranti, Ugadi, and Bathukamma, share stories
                across batches, and help new students find their footing. It is
                a community shaped by students, where every cohort contributes
                and everyone has room to take part.
              </p>
            </div>
          </div>
          <SurfaceCard as="aside" tone="sand">
            <h3 className="eb">A few things that make us</h3>
            <dl className="mt-6 divide-y divide-border">
              {[
                ["Campus", "Kamand Valley"],
                ["Structure", "Flat 1st–4th Year Collective"],
                ["Festivals", "Sankranti · Ugadi · Bathukamma"],
              ].map(([label, value]) => (
                <div className="grid gap-2 py-5 sm:grid-cols-[7rem_1fr]" key={label}>
                  <dt className="text-sm font-semibold text-[var(--ac)]">{label}</dt>
                  <dd className="serif text-lg font-semibold leading-snug">{value}</dd>
                </div>
              ))}
            </dl>
          </SurfaceCard>
        </div>
      </section>

      <section
        id="team"
        className="scroll-mt-24 border-y border-border bg-surface px-5 py-16 sm:px-8 sm:py-24 lg:px-12"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 max-w-3xl">
            <p className="eb">Across cohorts</p>
            <h2 className="serif mt-4 text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
              One community, many hands.
            </h2>
            <p className="cm mt-4 leading-7">
              Our committee has 5 members from each year. 4th-year students
              organize and run campus events, while 1st, 2nd, and 3rd-year
              students assist and support the work.
            </p>
          </div>

          <div className="space-y-12">
            {cohorts.map((cohort) => {
              const cohortMembers = coreTeam.filter((member) => member.cohort === cohort);
              if (cohortMembers.length === 0) return null;
              const cohortHeadingId = `cohort-${cohort.toLowerCase().replace(/\s+/g, "-")}`;

              return (
                <section key={cohort} aria-labelledby={cohortHeadingId}>
                  <div className="mb-5">
                    <h3 id={cohortHeadingId} className="serif text-2xl font-semibold">
                      {cohort}
                    </h3>
                    <p className="cm mt-1 text-sm">{cohortCaptions[cohort]}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                    {cohortMembers.map((member) => (
                      <TeamCard key={member.id} member={member} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
          <FacultyAdvisorCard advisorName={advisor?.name ?? null} />
        </div>
      </section>

      <section id="contact" className="scroll-mt-24 bg-bg px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 max-w-2xl">
            <p className="eb">Stay connected</p>
            <h2 className="serif mt-4 text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
              There is always room at the table.
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <SurfaceCard tone="inverse" className="p-7 sm:p-10">
              <p className="eb-inverse text-xs font-semibold uppercase tracking-[0.2em]">
                Follow along
              </p>
              <h3 className="serif mt-4 text-3xl font-semibold">Find us on Instagram</h3>
              <p className="mt-3 max-w-md leading-7 text-on-inverse/80">
                See community updates, festival moments, and the next chance to
                get together.
              </p>
              <a
                className="btn bi mt-7"
                href={site.urls.instagram}
                target="_blank"
                rel="noopener noreferrer"
              >
                Visit Instagram <ArrowUpRight aria-hidden="true" size={17} />
              </a>
            </SurfaceCard>
            <SurfaceCard tone="sand" className="p-7 sm:p-10">
              <p className="eb">{site.name} · IIT Mandi</p>
              <h3 className="serif mt-4 text-3xl font-semibold">Kamand is home, too.</h3>
              <p className="cm mt-3 flex items-start gap-2 leading-7">
                <MapPin className="ca mt-1 size-4 shrink-0" aria-hidden="true" />
                <span>{site.location}</span>
              </p>
              <Link className="btn bp mt-7" href="/community#feedback">
                Share feedback <ArrowUpRight aria-hidden="true" size={17} />
              </Link>
            </SurfaceCard>
          </div>
        </div>
      </section>
    </main>
  );
}
