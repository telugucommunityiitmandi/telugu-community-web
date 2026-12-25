"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Clock3, MapPin } from "lucide-react";
import type {
  MomentItem,
  PublicCatalog,
  PublicFestival,
  PublicFestivalEvent,
  Term,
  VolunteerArea,
} from "@/lib/types";
import { DateTile } from "@/components/ui/DateTile";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Select } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs } from "@/components/ui/Tabs";
import { Te } from "@/components/ui/Te";
import { volunteerSignup, volunteerWithdraw } from "@/lib/demo/actions";
import { useDemoState, useHydrated } from "@/lib/demo/store";
import { isDemo, useViewer } from "@/lib/seams/viewer";
import { useLiveCatalog } from "@/lib/seams/live-catalog";
import { formatIST, getCurrentTerm, getEffectiveTimes, getEventDisplayStatus, istDateKey, isWindowOpen } from "@/lib/time";
import { useNow } from "@/lib/use-now";
import { pickText } from "@/lib/lang";
import { safeHttpUrl } from "@/lib/safe-url";
import { getMyCommunityState } from "@/app/actions/community";
import VolunteerControlReal from "@/components/events/VolunteerControlReal";

const areas: { value: VolunteerArea; label: string }[] = [
  { value: "decoration", label: "Decoration" },
  { value: "food", label: "Food" },
  { value: "games", label: "Games" },
  { value: "registration_desk", label: "Registration Desk" },
  { value: "any", label: "Any" },
];

type ViewMode = "category" | "day";
type VolunteerState = {
  viewerId: string;
  areas: Record<string, VolunteerArea>;
  error: string;
};

function volunteerStateFor(
  viewerId: string,
  result: Awaited<ReturnType<typeof getMyCommunityState>>,
): VolunteerState {
  if (!result.ok) return { viewerId, areas: {}, error: result.message };
  return {
    viewerId,
    areas: Object.fromEntries(
      result.data.volunteering.map((item) => [item.festivalId, item.area]),
    ),
    error: "",
  };
}

function EventCard({ event, now, compact = false }: {
  event: PublicFestivalEvent;
  now: Date | null;
  compact?: boolean;
}) {
  const status = now ? getEventDisplayStatus(event, now) : null;
  const eventTitle = (
    <Link
      className="underline decoration-transparent underline-offset-4 hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      href={`/events/${encodeURIComponent(event.id)}`}
    >
      {pickText(event.title, "en")}
    </Link>
  );
  const statusNotice = status?.showBanner ? (
    <Notice
      tone={event.manualStatus === "cancelled" ? "error" : "warning"}
      title={event.manualStatus === "cancelled" ? "Cancelled" : event.manualStatus === "delayed" ? "Delayed" : "Rescheduled"}
    >
      {event.statusNote ? pickText(event.statusNote, "en") : "Please check this page for the latest event details."}
    </Notice>
  ) : null;

  if (compact) {
    return (
      <article className="py-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
          <div>
            <p className="eb">{formatIST(status?.effectiveStartsAt ?? event.startsAt, { hour: "numeric", minute: "2-digit" })} · {event.category.replace("_", " ")}</p>
            <h4 className="serif mt-1 text-xl font-semibold">{eventTitle}</h4>
            {event.title.te && <Te className="mt-1 text-muted">{event.title.te}</Te>}
            <p className="mt-2 flex items-start gap-2 text-sm text-muted">
              <MapPin className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
              {pickText(event.venue, "en")}
            </p>
          </div>
          {status ? <StatusBadge status={status} /> : <span className="text-sm text-muted">Checking status…</span>}
        </div>
        {statusNotice && <div className="mt-3">{statusNotice}</div>}
        <p className="mt-3 text-xs text-muted">Last updated by {event.updatedByName} · {formatIST(event.updatedAt)}</p>
      </article>
    );
  }

  return (
    <article className="border border-border bg-bg">
      <div className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-start sm:p-6">
        <div>
          <p className="eb">{event.category.replace("_", " ")}</p>
          <h3 className="serif mt-2 text-2xl font-semibold leading-tight">
            {eventTitle}
          </h3>
          {event.title.te && <Te className="mt-1 text-muted">{event.title.te}</Te>}
        </div>
        {status ? <StatusBadge status={status} /> : <span className="text-sm text-muted">Checking status…</span>}
      </div>
      <div className="grid gap-3 border-t border-border px-5 py-4 text-sm sm:grid-cols-2 sm:px-6">
        <p className="flex items-start gap-2 text-muted">
          <Clock3 className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
          <span>{formatIST(status?.effectiveStartsAt ?? event.startsAt)} – {formatIST(status?.effectiveEndsAt ?? event.endsAt)}</span>
        </p>
        <p className="flex items-start gap-2 text-muted">
          <MapPin className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
          <span>{pickText(event.venue, "en")}</span>
        </p>
      </div>
      {statusNotice && <div className="mx-5 mb-4 sm:mx-6">{statusNotice}</div>}
      <p className="px-5 pb-5 text-xs text-muted sm:px-6">
        Last updated by {event.updatedByName} · {formatIST(event.updatedAt)}
      </p>
    </article>
  );
}

function FestivalEvents({
  events,
  now,
}: {
  events: PublicFestivalEvent[];
  now: Date | null;
}) {
  const [mode, setMode] = useState<ViewMode>("category");
  const categories = [...new Set(events.map((event) => event.category))];
  const byDay = new Map<string, PublicFestivalEvent[]>();
  for (const event of events) {
    const key = istDateKey(getEffectiveTimes(event).startsAt);
    byDay.set(key, [...(byDay.get(key) ?? []), event]);
  }

  return (
    <div className="mt-6">
      <div className="mb-5 inline-flex flex-wrap gap-1 border border-border bg-surface p-1" role="group" aria-label="Festival event layout">
        {([
          ["category", "Category view"],
          ["day", "Day-wise schedule"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            className={`min-h-11 border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${mode === value ? "border-accent bg-accent text-on-inverse" : "border-transparent text-text hover:bg-bg"}`}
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
            <section key={date}>
              <h3 className="serif border-b border-border pb-3 text-2xl font-semibold">{formatIST(`${date}T00:00:00+05:30`, { dateStyle: "long" })}</h3>
              <ol className="divide-y divide-border border-y border-border">
                {dayEvents.sort((a, b) => Date.parse(getEffectiveTimes(a).startsAt) - Date.parse(getEffectiveTimes(b).startsAt)).map((event) => (
                  <li key={event.id}>
                    <EventCard event={event} now={now} compact />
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

function VolunteerStrip({
  festival,
  now,
  currentArea,
  onChanged,
  loadError,
}: {
  festival: PublicFestival;
  now: Date | null;
  currentArea: VolunteerArea | null;
  onChanged: () => void;
  loadError: string;
}) {
  const state = useDemoState();
  const hydrated = useHydrated();
  const viewer = useViewer();
  const [area, setArea] = useState<VolunteerArea>("any");
  const [message, setMessage] = useState("");
  const signup = isDemo ? state.volunteers.find((item) =>
    item.festivalId === festival.id && item.userId === viewer.id && item.withdrawnAt === null,
  ) : undefined;
  const open = now ? isWindowOpen(festival.volunteerWindow, now) : false;
  const opensLater = now
    ? festival.volunteerWindow.override !== "closed"
      && Date.parse(festival.volunteerWindow.opensAt) > now.getTime()
    : false;
  const stateLabel = signup
    ? "You’re signed up"
    : !now
      ? "Checking"
      : open
        ? "Open"
        : opensLater
          ? `Opens on ${formatIST(festival.volunteerWindow.opensAt, { dateStyle: "long" })}`
          : "Closed";
  if (!isDemo) {
    return (
      <VolunteerControlReal
        festivalId={festival.id}
        windowOpen={open}
        currentArea={currentArea}
        onChanged={onChanged}
        loadError={loadError}
      />
    );
  }
  const act = () => {
    setMessage("");
    if (!isDemo || !now) return;
    const ctx = { viewer, now: now.toISOString() };
    const result = signup
      ? volunteerWithdraw(ctx, { festivalId: festival.id })
      : volunteerSignup(ctx, { festivalId: festival.id, area });
    if (!result.ok) setMessage(result.message);
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 border-y border-border py-3 text-sm sm:flex-nowrap">
      <span className="font-semibold">Volunteer</span>
      <span className="inline-flex min-h-8 items-center border border-border bg-surface px-2.5 text-xs font-semibold text-muted">{stateLabel}</span>
      {signup && <span className="text-muted">{areas.find((item) => item.value === signup.area)?.label}</span>}
      {open && isDemo && hydrated && viewer.role === "guest" && <span className="text-muted">Sign in to volunteer</span>}
      {open && isDemo && hydrated && viewer.role !== "guest" && (
        <>
          {!signup && (
            <Field label="Preferred area">
              <Select value={area} onChange={(event) => setArea(event.target.value as VolunteerArea)}>
                {areas.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </Select>
            </Field>
          )}
          <button className="btn bo px-4 py-2.5 text-sm" onClick={act} type="button">
            {signup ? "Withdraw" : "Sign up"}
          </button>
        </>
      )}
      {message && <span role="alert" className="text-accent">{message}</span>}
    </div>
  );
}

function FestivalSection({
  festival,
  events,
  now,
  volunteerAreas,
  onVolunteerChanged,
  volunteerStateError,
}: {
  festival: PublicFestival;
  events: PublicFestivalEvent[];
  now: Date | null;
  volunteerAreas: Record<string, VolunteerArea>;
  onVolunteerChanged: () => void;
  volunteerStateError: string;
}) {
  const gallery = safeHttpUrl(festival.galleryUrl);
  return (
    <article id={`festival-${festival.id}`} className="scroll-mt-28 border-t border-border py-8 first:border-t-0">
      <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <h3 className="serif text-3xl font-semibold leading-tight sm:text-4xl">{pickText(festival.name, "en")}</h3>
          {festival.name.te && <Te className="mt-1 text-muted">{festival.name.te}</Te>}
          {festival.tagline && <p className="mt-2 text-muted">{pickText(festival.tagline, "en")}</p>}
        </div>
        <p className="text-sm font-medium text-accent">
          {formatIST(festival.startsAt, { dateStyle: "long" })}
          {istDateKey(festival.startsAt) !== istDateKey(festival.endsAt)
            ? ` – ${formatIST(festival.endsAt, { dateStyle: "long" })}`
            : ""}
        </p>
      </div>
      {gallery && (
        <a className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent underline underline-offset-4" href={gallery} target="_blank" rel="noopener noreferrer">
          Photo gallery archive <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      )}
      <VolunteerStrip
        festival={festival}
        now={now}
        currentArea={volunteerAreas[festival.id] ?? null}
        onChanged={onVolunteerChanged}
        loadError={volunteerStateError}
      />
      {events.length > 0
        ? <FestivalEvents events={events} now={now} />
        : <p className="mt-5 text-sm text-muted">Event details will be shared soon.</p>}
    </article>
  );
}

function FestivalIndexStrip({ festivals }: { festivals: PublicFestival[] }) {
  if (festivals.length === 0) return null;

  return (
    <nav aria-label="Festivals in this term" className="mt-6 overflow-x-auto">
      <ul className="flex w-max min-w-full gap-3 pb-2">
        {festivals.map((festival) => (
          <li key={festival.id}>
            <a
              className="flex min-h-16 min-w-56 items-center gap-3 border border-border bg-surface p-2.5 hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              href={`#festival-${festival.id}`}
            >
              <DateTile iso={festival.startsAt} />
              <span className="grid">
                <span className="font-semibold">{pickText(festival.name, "en")}</span>
                {festival.name.te && <Te className="text-muted">{festival.name.te}</Te>}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function TermFestivals({
  term,
  festivals,
  events,
  now,
  volunteerAreas,
  onVolunteerChanged,
  volunteerStateError,
}: {
  term: Term;
  festivals: PublicFestival[];
  events: PublicFestivalEvent[];
  now: Date | null;
  volunteerAreas: Record<string, VolunteerArea>;
  onVolunteerChanged: () => void;
  volunteerStateError: string;
}) {
  return (
    <section className="mt-8" aria-label={term.label}>
      <h3 className="serif text-3xl font-semibold sm:text-4xl">{term.label}</h3>
      <FestivalIndexStrip festivals={festivals} />
      <div className="mt-5">
        {festivals.map((festival) => (
          <FestivalSection
            key={festival.id}
            festival={festival}
            events={events.filter((event) => event.festivalId === festival.id)}
            now={now}
            volunteerAreas={volunteerAreas}
            onVolunteerChanged={onVolunteerChanged}
            volunteerStateError={volunteerStateError}
          />
        ))}
      </div>
    </section>
  );
}

export default function EventsExperience({
  initialCatalog,
  defaultTermId,
  moments,
}: {
  initialCatalog: PublicCatalog;
  defaultTermId: string | null;
  moments: readonly MomentItem[];
}) {
  const catalog = useLiveCatalog(initialCatalog);
  const hydrated = useHydrated();
  const now = useNow();
  const viewer = useViewer();
  const [volunteerState, setVolunteerState] = useState<VolunteerState | null>(null);
  const refreshMyCommunityState = useCallback(async () => {
    const viewerId = viewer.id;
    if (!viewerId || (viewer.role !== "student" && viewer.role !== "admin")) return;
    try {
      const result = await getMyCommunityState();
      setVolunteerState(volunteerStateFor(viewerId, result));
    } catch {
      setVolunteerState({
        viewerId,
        areas: {},
        error: "Unable to load your volunteer sign-ups.",
      });
    }
  }, [viewer.id, viewer.role]);
  useEffect(() => {
    if (!viewer.id || (viewer.role !== "student" && viewer.role !== "admin")) {
      return;
    }
    if (isDemo) return;
    const viewerId = viewer.id;
    let active = true;
    void getMyCommunityState()
      .then((result) => {
        if (active) setVolunteerState(volunteerStateFor(viewerId, result));
      })
      .catch(() => {
        if (active) {
          setVolunteerState({
            viewerId,
            areas: {},
            error: "Unable to load your volunteer sign-ups.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [viewer.id, viewer.role]);
  const activeVolunteerState = volunteerState?.viewerId === viewer.id
    ? volunteerState
    : null;
  const volunteerAreas = activeVolunteerState?.areas ?? {};
  const volunteerStateError = activeVolunteerState?.error ?? "";
  const { terms, festivals, events } = catalog;
  const currentTerm = now ? getCurrentTerm(terms, now) : null;
  const festivalGroups = terms.map((term) => ({
    term,
    festivals: festivals.filter((festival) => festival.termId === term.id)
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
  })).filter((group) => group.festivals.length > 0);
  const primaryGroup = festivalGroups.find((group) => group.term.id === defaultTermId)
    ?? festivalGroups.find((group) => group.term.id === currentTerm?.id)
    ?? festivalGroups[0];
  const archiveGroups = now
    ? festivalGroups
      .filter((group) => Date.parse(group.term.endsAt) <= now.getTime())
      .sort((a, b) => Date.parse(b.term.startsAt) - Date.parse(a.term.startsAt))
    : [];
  const futureGroups = festivalGroups.filter((group) =>
    group !== primaryGroup
    && !archiveGroups.includes(group)
    && (!now || Date.parse(group.term.startsAt) > now.getTime()),
  );
  const [termView, setTermView] = useState<"current" | "archive">("current");

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === "#past") setTermView("archive");
      if (window.location.hash === "#upcoming") setTermView("current");
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  return (
    <>
      <section id="upcoming" className="scroll-mt-24 bg-bg px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <p className="eb">On the horizon</p>
          <h2 className="serif mt-3 max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">
            Gatherings worth looking forward to.
          </h2>
          <div id="past" className="scroll-mt-24 mt-8">
            <Tabs
              tabs={[
                { id: "current", label: "This semester" },
                { id: "archive", label: "Archive" },
              ]}
              value={termView}
              onChange={(value) => {
                if (value !== "current" && value !== "archive") return;
                setTermView(value);
                window.history.replaceState(null, "", value === "archive" ? "#past" : "#upcoming");
              }}
              label="Festival term"
            />
          </div>
          <div id="panel-current" className="mt-3" role="tabpanel" aria-labelledby="tab-current" tabIndex={0} hidden={termView !== "current"}>
            {primaryGroup ? (
                <TermFestivals
                  term={primaryGroup.term}
                  festivals={primaryGroup.festivals}
                  events={events}
                  now={now}
                  volunteerAreas={volunteerAreas}
                  onVolunteerChanged={refreshMyCommunityState}
                  volunteerStateError={volunteerStateError}
                />
            ) : (
              <div className="mt-6"><EmptyState title="Festival details will be announced soon." /></div>
            )}
            {futureGroups.map(({ term, festivals: termFestivals }) => (
              <TermFestivals
                key={term.id}
                term={term}
                festivals={termFestivals}
                events={events}
                now={now}
                volunteerAreas={volunteerAreas}
                onVolunteerChanged={refreshMyCommunityState}
                volunteerStateError={volunteerStateError}
              />
            ))}
          </div>
          <div id="panel-archive" className="mt-3" role="tabpanel" aria-labelledby="tab-archive" tabIndex={0} hidden={termView !== "archive"}>
            {archiveGroups.length > 0 ? (
              archiveGroups.map(({ term, festivals: termFestivals }) => (
                <TermFestivals
                  key={term.id}
                  term={term}
                  festivals={termFestivals}
                  events={events}
                  now={now}
                  volunteerAreas={volunteerAreas}
                  onVolunteerChanged={refreshMyCommunityState}
                  volunteerStateError={volunteerStateError}
                />
              ))
            ) : (
              <div className="mt-6"><EmptyState title="No past festival terms yet." description="Past festivals will appear here after their term ends." /></div>
            )}
          </div>
          {!hydrated && <p className="sr-only" aria-live="polite">Loading saved demo updates.</p>}
        </div>
      </section>
      <section className="border-y border-border bg-surface px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <p className="eb"><Te className="mr-2">జ్ఞాపకాలు</Te>Past gatherings</p>
          <h2 className="serif mt-3 text-4xl font-semibold sm:text-5xl">Kamand moments, kept close.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {moments.map((moment) => (
              <article className="border border-border bg-bg p-6" key={moment.id}>
                <p className="eb">{moment.date} · {moment.category}</p>
                <h3 className="serif mt-2 text-2xl font-semibold">{moment.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{moment.description}</p>
                <p className="mt-4 text-sm text-muted">{moment.location}</p>
              </article>
            ))}
          </div>
          {now && festivals.some((festival) => Date.parse(festival.endsAt) < now.getTime() && safeHttpUrl(festival.galleryUrl)) && (
            <div className="mt-8 flex flex-wrap gap-4">
              {festivals.filter((festival) => Date.parse(festival.endsAt) < now.getTime()).map((festival) => {
                const url = safeHttpUrl(festival.galleryUrl);
                return url ? (
                  <a className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent underline underline-offset-4" href={url} key={festival.id} target="_blank" rel="noopener noreferrer">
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
