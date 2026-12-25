"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Clock3, MapPin } from "lucide-react";
import type {
  Festival,
  FestivalEvent,
  MomentItem,
  Term,
  VolunteerArea,
} from "@/lib/types";
import { volunteerSignup, volunteerWithdraw } from "@/lib/demo/actions";
import { useLiveDemoData } from "@/lib/data";
import { formatIST, getCurrentTerm, getEffectiveTimes, getEventDisplayStatus, istDateKey, isWindowOpen } from "@/lib/time";
import { useNow } from "@/lib/use-now";
import { pickText } from "@/lib/lang";
import { safeHttpUrl } from "@/lib/safe-url";

const areas: { value: VolunteerArea; label: string }[] = [
  { value: "decoration", label: "Decoration" },
  { value: "food", label: "Food" },
  { value: "games", label: "Games" },
  { value: "registration_desk", label: "Registration Desk" },
  { value: "any", label: "Any" },
];

type ViewMode = "category" | "day";

function StatusBadge({ event, now }: { event: FestivalEvent; now: Date }) {
  const status = getEventDisplayStatus(event, now);
  const label = event.manualStatus === "cancelled"
    ? "Cancelled"
    : status.computed === "live"
      ? "Live Now"
      : status.computed === "completed"
        ? "Completed"
        : "Upcoming";
  const color = label === "Cancelled"
    ? "border-[var(--ac)] text-[var(--ac)]"
    : label === "Live Now"
      ? "border-[var(--gd)] text-[var(--tx)]"
      : "border-[var(--bd)] text-[var(--mu)]";
  const manual = event.manualStatus === "delayed" ? "Delayed"
    : event.manualStatus === "rescheduled" ? "Rescheduled" : null;

  return (
    <span className="flex flex-wrap items-center gap-2 text-xs font-semibold">
      <span className={`inline-flex min-h-8 items-center border px-2.5 ${color}`}>{label}</span>
      {manual && (
        <span className="inline-flex min-h-8 items-center border border-[var(--gd)] bg-[var(--sf)] px-2.5 text-[var(--mu)]">
          {manual}
        </span>
      )}
    </span>
  );
}

function EventCard({ event, now }: { event: FestivalEvent; now: Date }) {
  const status = getEventDisplayStatus(event, now);
  return (
    <article className="border border-[var(--bd)] bgp">
      <div className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-start sm:p-6">
        <div>
          <p className="eb">{event.category.replace("_", " ")}</p>
          <h3 className="serif mt-2 text-2xl font-semibold leading-tight">
            <Link className="underline decoration-transparent underline-offset-4 hover:decoration-[var(--ac)] focus-visible:outline-2 focus-visible:outline-[var(--gd)]" href={`/events/${encodeURIComponent(event.id)}`}>
              {pickText(event.title, "en")}
            </Link>
          </h3>
          {event.title.te && (
            <p className="te mt-1 text-[var(--mu)] [letter-spacing:0] [line-height:1.6]">{event.title.te}</p>
          )}
        </div>
        <StatusBadge event={event} now={now} />
      </div>
      <div className="grid gap-3 border-t border-[var(--bd)] px-5 py-4 text-sm sm:grid-cols-2 sm:px-6">
        <p className="flex items-start gap-2 text-[var(--mu)]">
          <Clock3 className="mt-0.5 size-4 shrink-0 text-[var(--ac)]" aria-hidden="true" />
          <span>{formatIST(status.effectiveStartsAt)} – {formatIST(status.effectiveEndsAt)}</span>
        </p>
        <p className="flex items-start gap-2 text-[var(--mu)]">
          <MapPin className="mt-0.5 size-4 shrink-0 text-[var(--ac)]" aria-hidden="true" />
          <span>{pickText(event.venue, "en")}</span>
        </p>
      </div>
      {status.showBanner && (
        <div className="mx-5 mb-4 border-l-4 border-[var(--ac)] bg-[var(--sf)] px-4 py-3 text-sm sm:mx-6">
          <strong className="mr-2">{event.manualStatus === "cancelled" ? "Cancelled" : event.manualStatus === "delayed" ? "Delayed" : "Rescheduled"}</strong>
          {event.statusNote ? pickText(event.statusNote, "en") : "Please check this page for the latest event details."}
        </div>
      )}
      <p className="px-5 pb-5 text-xs text-[var(--mu)] sm:px-6">
        Last updated by {event.updatedBy.name} · {formatIST(event.updatedAt)}
      </p>
    </article>
  );
}

function FestivalEvents({
  events,
  now,
}: {
  events: FestivalEvent[];
  now: Date;
}) {
  const [mode, setMode] = useState<ViewMode>("category");
  const categories = [...new Set(events.map((event) => event.category))];
  const byDay = new Map<string, FestivalEvent[]>();
  for (const event of events) {
    const key = istDateKey(getEffectiveTimes(event).startsAt);
    byDay.set(key, [...(byDay.get(key) ?? []), event]);
  }

  return (
    <div className="mt-6">
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Festival event layout">
        {([
          ["category", "Category view"],
          ["day", "Day-wise schedule"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            className={`min-h-11 border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gd)] ${mode === value ? "border-[var(--ac)] bg-[var(--ac)] text-[#FAF6F0]" : "border-[var(--bd)] text-[var(--tx)]"}`}
            type="button"
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "category" ? (
        <div className="space-y-7">
          {categories.map((category) => (
            <section key={category} aria-label={`${category} events`}>
              <h3 className="eb mb-3">{category.replace("_", " ")}</h3>
              <div className="grid gap-4 lg:grid-cols-2">
                {events.filter((event) => event.category === category).map((event) => (
                  <EventCard key={event.id} event={event} now={now} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {[...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, dayEvents]) => (
            <section className="border-l-2 border-[var(--gd)] pl-4 sm:pl-6" key={date}>
              <h3 className="serif mb-4 text-2xl font-semibold">{formatIST(`${date}T00:00:00+05:30`, { dateStyle: "long" })}</h3>
              <ol className="space-y-4">
                {dayEvents.sort((a, b) => Date.parse(getEffectiveTimes(a).startsAt) - Date.parse(getEffectiveTimes(b).startsAt)).map((event) => (
                  <li className="grid gap-2 sm:grid-cols-[10rem_1fr]" key={event.id}>
                    <p className="pt-1 text-sm font-semibold text-[var(--ac)]">{formatIST(getEffectiveTimes(event).startsAt, { hour: "numeric", minute: "2-digit" })}</p>
                    <EventCard event={event} now={now} />
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function VolunteerStrip({ festival, now }: { festival: Festival; now: Date }) {
  const { state, hydrated } = useLiveDemoData();
  const viewer = state.viewer;
  const [area, setArea] = useState<VolunteerArea>("any");
  const [message, setMessage] = useState("");
  const signup = state.volunteers.find((item) =>
    item.festivalId === festival.id && item.userId === viewer.id && item.withdrawnAt === null,
  );
  const open = isWindowOpen(festival.volunteerWindow, now);
  const act = () => {
    setMessage("");
    const ctx = { viewer, now: now.toISOString() };
    const result = signup
      ? volunteerWithdraw(ctx, { festivalId: festival.id })
      : volunteerSignup(ctx, { festivalId: festival.id, area });
    if (!result.ok) setMessage(result.message);
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 border-y border-[var(--bd)] py-3 text-sm">
      <span className="font-semibold">Volunteer</span>
      {!open ? (
        festival.volunteerWindow.override !== "closed"
          && Date.parse(festival.volunteerWindow.opensAt) > now.getTime()
          ? <span className="text-[var(--mu)]">Opens on {formatIST(festival.volunteerWindow.opensAt, { dateStyle: "long" })}</span>
          : <span className="text-[var(--mu)]">Closed</span>
      ) : !hydrated || viewer.role === "guest" ? (
        <span className="text-[var(--mu)]">Sign in to volunteer</span>
      ) : (
        <>
          {!signup && (
            <label className="flex min-h-11 items-center gap-2 text-[var(--mu)]">
              Preferred area
              <select
                className="min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-3 text-[var(--tx)] focus-visible:outline-2 focus-visible:outline-[var(--gd)]"
                value={area}
                onChange={(event) => setArea(event.target.value as VolunteerArea)}
              >
                {areas.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
          )}
          <button className="min-h-11 border border-[var(--ac)] px-4 font-semibold text-[var(--ac)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gd)]" onClick={act} type="button">
            {signup ? "Withdraw" : "Sign up"}
          </button>
          {signup && <span className="text-[var(--mu)]">You’re signed up · {areas.find((item) => item.value === signup.area)?.label}</span>}
        </>
      )}
      {message && <span role="alert" className="text-[var(--ac)]">{message}</span>}
    </div>
  );
}

function FestivalSection({ festival, events, term, now }: {
  festival: Festival;
  events: FestivalEvent[];
  term: Term | undefined;
  now: Date;
}) {
  const gallery = safeHttpUrl(festival.galleryUrl);
  return (
    <article className="border-t border-[var(--bd)] py-8 first:border-t-0">
      <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          {term && <p className="eb">{term.label}</p>}
          <h2 className="serif mt-2 text-3xl font-semibold leading-tight sm:text-4xl">{pickText(festival.name, "en")}</h2>
          {festival.name.te && <p className="te mt-1 text-[var(--mu)] [letter-spacing:0] [line-height:1.6]">{festival.name.te}</p>}
          {festival.tagline && <p className="mt-2 text-[var(--mu)]">{pickText(festival.tagline, "en")}</p>}
        </div>
        <p className="text-sm font-medium text-[var(--ac)]">
          {formatIST(festival.startsAt, { dateStyle: "long" })}
          {istDateKey(festival.startsAt) !== istDateKey(festival.endsAt)
            ? ` – ${formatIST(festival.endsAt, { dateStyle: "long" })}`
            : ""}
        </p>
      </div>
      {gallery && (
        <a className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[var(--ac)] underline underline-offset-4" href={gallery} target="_blank" rel="noopener noreferrer">
          Photo gallery archive <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      )}
      <VolunteerStrip festival={festival} now={now} />
      {events.length > 0
        ? <FestivalEvents events={events} now={now} />
        : <p className="mt-5 text-sm text-[var(--mu)]">Event details will be shared soon.</p>}
    </article>
  );
}

export default function EventsExperience({ moments }: { moments: readonly MomentItem[] }) {
  const { state, hydrated } = useLiveDemoData();
  const now = useNow();
  const terms = state.terms;
  const festivals = state.festivals.filter((festival) => festival.deletedAt === null);
  const events = state.events.filter((event) => event.deletedAt === null);
  const currentTerm = now ? getCurrentTerm(terms, now) : null;
  const festivalGroups = terms.map((term) => ({
    term,
    festivals: festivals.filter((festival) => festival.termId === term.id)
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
  })).filter((group) => group.festivals.length > 0);
  const primaryGroup = currentTerm
    ? festivalGroups.find((group) => group.term.id === currentTerm.id)
    : undefined;
  const pastGroups = now
    ? festivalGroups.filter((group) => group.term.id !== currentTerm?.id && Date.parse(group.term.endsAt) <= now.getTime())
    : [];
  const otherGroups = festivalGroups.filter((group) =>
    group !== primaryGroup && !pastGroups.includes(group),
  );
  const [archiveOpen, setArchiveOpen] = useState(false);

  return (
    <>
      <section id="upcoming" className="scroll-mt-24 bgp px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <p className="eb">On the horizon</p>
          <h2 className="serif mt-3 max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">
            Gatherings worth looking forward to.
          </h2>
          {!now || !hydrated ? (
            <p className="mt-8 border-l-2 border-[var(--gd)] py-2 pl-4 text-[var(--mu)]" aria-live="polite">
              Loading the live festival schedule…
            </p>
          ) : (
            <div className="mt-8">
              {primaryGroup && (
                <section aria-label={`Current term: ${primaryGroup.term.label}`}>
                  <p className="eb mb-5">{primaryGroup.term.label}</p>
                  {primaryGroup.festivals.map((festival) => (
                    <FestivalSection
                      key={festival.id}
                      festival={festival}
                      term={primaryGroup.term}
                      events={events.filter((event) => event.festivalId === festival.id)}
                      now={now}
                    />
                  ))}
                </section>
              )}
              {otherGroups.map(({ term, festivals: termFestivals }) => (
                <section className="mt-10 border-t border-[var(--bd)] pt-7" key={term.id}>
                  <p className="eb mb-5">{term.label}</p>
                  {termFestivals.map((festival) => (
                    <FestivalSection
                      key={festival.id}
                      festival={festival}
                      term={term}
                      events={events.filter((event) => event.festivalId === festival.id)}
                      now={now}
                    />
                  ))}
                </section>
              ))}
              {pastGroups.length > 0 && (
                <section className="mt-10 border-t border-[var(--bd)] pt-7">
                  <button
                    className="flex min-h-11 items-center gap-3 text-left"
                    type="button"
                    aria-expanded={archiveOpen}
                    onClick={() => setArchiveOpen((open) => !open)}
                  >
                    <span className="serif text-2xl font-semibold">Archive</span>
                    <span className="text-sm text-[var(--mu)]">{archiveOpen ? "−" : "+"} {pastGroups.length} past terms</span>
                  </button>
                  {archiveOpen && (
                    <div className="mt-4" data-lenis-prevent>
                      {pastGroups.sort((a, b) => Date.parse(b.term.startsAt) - Date.parse(a.term.startsAt)).map(({ term, festivals: termFestivals }) => (
                        <section key={term.id}>
                          <p className="eb mb-5">{term.label}</p>
                          {termFestivals.map((festival) => (
                            <FestivalSection
                              key={festival.id}
                              festival={festival}
                              term={term}
                              events={events.filter((event) => event.festivalId === festival.id)}
                              now={now}
                            />
                          ))}
                        </section>
                      ))}
                    </div>
                  )}
                </section>
              )}
              {festivalGroups.length === 0 && <p className="mt-8 text-[var(--mu)]">Festival details will be announced soon.</p>}
            </div>
          )}
        </div>
      </section>
      <section id="past" className="scroll-mt-24 border-y border-[var(--bd)] bg-[var(--sf)] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <p className="eb"><span className="te mr-2 [letter-spacing:0]">జ్ఞాపకాలు</span>Past gatherings</p>
          <h2 className="serif mt-3 text-4xl font-semibold sm:text-5xl">Kamand moments, kept close.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {moments.map((moment) => (
              <article className="border border-[var(--bd)] bgp p-6" key={moment.id}>
                <p className="eb">{moment.date} · {moment.category}</p>
                <h3 className="serif mt-2 text-2xl font-semibold">{moment.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--mu)]">{moment.description}</p>
                <p className="mt-4 text-sm text-[var(--mu)]">{moment.location}</p>
              </article>
            ))}
          </div>
          {now && festivals.some((festival) => Date.parse(festival.endsAt) < now.getTime() && safeHttpUrl(festival.galleryUrl)) && (
            <div className="mt-8 flex flex-wrap gap-4">
              {festivals.filter((festival) => Date.parse(festival.endsAt) < now.getTime()).map((festival) => {
                const url = safeHttpUrl(festival.galleryUrl);
                return url ? (
                  <a className="inline-flex min-h-11 items-center gap-1 font-semibold text-[var(--ac)] underline underline-offset-4" href={url} key={festival.id} target="_blank" rel="noopener noreferrer">
                    {pickText(festival.name, "en")} photo archive <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                ) : null;
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
