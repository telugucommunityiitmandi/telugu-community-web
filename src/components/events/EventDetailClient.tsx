"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, CalendarPlus } from "lucide-react";
import RegisterPanelReal from "@/components/events/RegisterPanelReal";
import { Notice } from "@/components/ui/Notice";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { Tabs } from "@/components/ui/Tabs";
import { Te } from "@/components/ui/Te";
import { site } from "@/config/site";
import { pickText } from "@/lib/lang";
import { buildIcs, googleCalendarUrl } from "@/lib/ics";
import { ordinal } from "@/lib/labels";
import { safeHttpUrl } from "@/lib/safe-url";
import {
  formatIST,
  getEffectiveTimes,
  getEventDisplayStatus,
  isEventRegistrationOpen,
} from "@/lib/time";
import { useNow } from "@/lib/use-now";
import { useViewer } from "@/lib/seams/viewer";
import type {
  PublicEventResult,
  PublicFestival,
  PublicFestivalEvent,
  PublicTeam,
  PublicTeamSet,
  SeatSnapshot,
} from "@/lib/types";

type Tab = "Overview" | "Register" | "Teams" | "Results";
const tabByHash: Record<string, Tab> = {
  overview: "Overview",
  register: "Register",
  teams: "Teams",
  results: "Results",
};
const calendarNote = "Calendar copies don't update if the schedule changes; check this page.";

function StatusBanner({ event, now }: { event: PublicFestivalEvent; now: Date }) {
  const status = getEventDisplayStatus(event, now);
  if (!status.showBanner) return null;
  return (
    <div className="mt-5">
      <Notice
        tone={event.manualStatus === "cancelled" ? "error" : "warning"}
        title={event.manualStatus === "cancelled" ? "Cancelled" : event.manualStatus === "delayed" ? "Delayed" : "Rescheduled"}
      >
        {event.statusNote ? pickText(event.statusNote, "en") : "Please check this page for the latest event details."}
      </Notice>
    </div>
  );
}

function CalendarActions({ event }: { event: PublicFestivalEvent }) {
  const download = () => {
    const blob = new Blob([buildIcs(event)], { type: "text/calendar;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `${event.id}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  };
  return (
    <div className="mt-7 border-t border-border pt-5">
      <p className="eb">Keep the date</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button className="btn bp min-h-11 px-4 py-2.5 text-sm" onClick={download} type="button">
          <CalendarPlus size={17} aria-hidden="true" /> Add to calendar (.ics)
        </button>
        <a className="btn bo min-h-11 px-4 py-2.5 text-sm" href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer">
          Add to Google Calendar <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <p className="mt-3 text-xs text-muted">{calendarNote}</p>
    </div>
  );
}

function Overview({ event }: { event: PublicFestivalEvent }) {
  return (
    <div>
      <p className="max-w-3xl text-base leading-7 text-muted">{pickText(event.description, "en")}</p>
      <div className="mt-6 grid gap-5 border-y border-border py-5 sm:grid-cols-2">
        <div>
          <p className="eb">When &amp; where</p>
          <p className="mt-2 leading-6">{formatIST(event.overrideStartsAt ?? event.startsAt)} – {formatIST(event.overrideEndsAt ?? event.endsAt)}</p>
          <p className="mt-1 text-muted">{pickText(event.venue, "en")}</p>
        </div>
        {event.eligibility && (
          <div>
            <p className="eb">Eligibility</p>
            <p className="mt-2 leading-6">{pickText(event.eligibility, "en")}</p>
          </div>
        )}
        {event.rules && (
          <div className="sm:col-span-2">
            <p className="eb">Rules</p>
            <p className="mt-2 whitespace-pre-line leading-6">{pickText(event.rules, "en")}</p>
          </div>
        )}
      </div>
      <CalendarActions event={event} />
    </div>
  );
}

function TeamsPanel({ teams }: { teams: PublicTeam[] | undefined }) {
  if (!teams?.length) return <Notice tone="info">Teams will be published after registration closes.</Notice>;
  return (
    <div className="space-y-5">
      {teams.map((team) => (
        <article className="border border-border bg-surface p-5" key={team.name}>
          <h3 className="serif text-2xl font-semibold">{team.name}</h3>
          <ul className="mt-3 grid gap-x-5 sm:grid-cols-2">
            {team.members.map((member, index) => <li className="min-h-11 border-t border-border py-3 text-sm" key={`${member.name}-${index}`}>{member.name} <span className="text-muted">· {member.year}</span></li>)}
          </ul>
        </article>
      ))}
    </div>
  );
}

function ResultsPanel({ result }: { result: PublicEventResult | null }) {
  if (!result?.published) return <Notice tone="info">Results have not been published yet.</Notice>;
  return (
    <div>
      {result.summary && <p className="mb-5 max-w-3xl leading-7 text-muted">{pickText(result.summary, "en")}</p>}
      <ol className="divide-y divide-border border-y border-border">
        {result.placements.map((placement) => (
          <li className="grid min-h-16 grid-cols-[3.5rem_1fr_auto] items-center gap-3" key={`${placement.rank}-${placement.label}`}>
            <span className="inline-flex min-h-9 items-center justify-center border border-gold-text bg-gold-soft px-2 text-sm font-semibold text-gold-text">{ordinal(placement.rank)}</span>
            <span className="font-semibold">{placement.label}</span>
            {placement.score && <span className="text-sm text-muted">{placement.score}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function RegistrationPanel({
  event,
  now,
  seats,
}: {
  event: PublicFestivalEvent;
  now: Date;
  seats: SeatSnapshot | null;
}) {
  if (event.manualStatus === "cancelled") return <Notice tone="error">Registration is closed for this cancelled event.</Notice>;
  if (event.registration.mode === "none") return <Notice tone="info">No registration needed.</Notice>;
  if (event.registration.mode === "external") {
    const url = safeHttpUrl(event.registration.externalUrl);
    return (
      <div>
        {url && !url.includes("your-")
          ? <a className="btn bp" href={url} target="_blank" rel="noopener noreferrer">Register via Google Form <ArrowUpRight size={16} aria-hidden="true" /></a>
          : <p className="text-muted">The registration link is not available yet.</p>}
        <p className="mt-3 text-sm text-muted">This registration is tracked outside this site.</p>
      </div>
    );
  }
  if (!isEventRegistrationOpen(event, now)) {
    const registration = event.registration;
    const opens = registration.override !== "closed"
      && Date.parse(registration.opensAt) > now.getTime();
    return <Notice tone="info">{opens ? `Registration opens ${formatIST(registration.opensAt, { dateStyle: "long" })}.` : "Registration is closed."}</Notice>;
  }
  return (
    <div className="space-y-4">
      {seats && seats.capacity !== null && (
        <p className="text-sm text-muted">{seats.full ? "Full" : `${seats.taken} / ${seats.capacity} seats`}</p>
      )}
      <RegisterPanelReal event={event} />
    </div>
  );
}

function EventSummary({
  event,
  now,
  seats,
  onRegister,
}: {
  event: PublicFestivalEvent;
  now: Date;
  seats: SeatSnapshot | null;
  onRegister: () => void;
}) {
  const times = getEffectiveTimes(event);
  const capacity = event.registration.mode !== "none" && event.registration.mode !== "external"
    ? event.registration.maxCapacity
    : null;
  return (
    <aside className="order-1 lg:col-span-4 lg:order-2 lg:sticky lg:top-24 lg:self-start" aria-label="Event summary">
      <SurfaceCard className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="eb">Event details</h2>
          <StatusBadge status={getEventDisplayStatus(event, now)} />
        </div>
        <StatusBanner event={event} now={now} />
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="font-semibold">Date &amp; time (IST)</dt>
            <dd className="mt-1 text-muted">{formatIST(times.startsAt, { dateStyle: "full" })}</dd>
            <dd className="text-muted">{formatIST(times.startsAt, { hour: "numeric", minute: "2-digit" })} – {formatIST(times.endsAt, { hour: "numeric", minute: "2-digit" })}</dd>
          </div>
          <div><dt className="font-semibold">Venue</dt><dd className="mt-1 text-muted">{pickText(event.venue, "en")}</dd></div>
          {capacity !== null && <div><dt className="font-semibold">Capacity</dt><dd className="mt-1 text-muted">{seats?.full ? "Full" : `${seats?.taken ?? 0} / ${capacity} seats`}</dd></div>}
        </dl>
        <button className="btn bp w-full" type="button" onClick={onRegister}>Registration details</button>
      </SurfaceCard>
    </aside>
  );
}

export default function EventDetailClient({
  initialEvent,
  initialFestival,
  initialTeamSet,
  initialResult,
  initialSeats,
}: {
  initialEvent: PublicFestivalEvent | null;
  initialFestival: PublicFestival | null;
  initialTeamSet: PublicTeamSet | null;
  initialResult: PublicEventResult | null;
  initialSeats: SeatSnapshot | null;
}) {
  const viewer = useViewer();
  const now = useNow();
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const event = initialEvent;
  const gallery = safeHttpUrl(initialFestival?.galleryUrl);
  const availableTabs: Tab[] = [
    "Overview",
    "Register",
    ...(event?.registration.mode === "core_teams" || event?.registration.mode === "self_teams" ? ["Teams" as const] : []),
    ...(initialResult || viewer.role === "admin" || viewer.role === "advisor" ? ["Results" as const] : []),
  ];
  const tabKey = availableTabs.map((tab) => tab.toLowerCase()).join(",");

  useEffect(() => {
    const activateHashTab = () => {
      const tabId = window.location.hash.slice(1).toLowerCase();
      if (!tabKey.split(",").includes(tabId) || tabId === "overview") return;
      const next = tabByHash[tabId];
      if (!next) return;
      setActiveTab(next);
      window.requestAnimationFrame(() => document.getElementById("event-tablist")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    };
    activateHashTab();
    window.addEventListener("hashchange", activateHashTab);
    return () => window.removeEventListener("hashchange", activateHashTab);
  }, [tabKey]);

  if (!now) return <main className="min-h-[65vh] bg-bg px-5 py-20 sm:px-8 lg:px-12"><p className="mx-auto max-w-4xl text-muted">Loading event details…</p></main>;
  if (!event) {
    return (
      <main className="min-h-[65vh] bg-bg px-5 py-20 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <p className="eb">Event not found</p>
          <h1 className="serif mt-3 text-4xl font-semibold">This event is no longer available.</h1>
          <Link className="btn bo mt-6 min-h-11 px-4 py-2.5 text-sm" href="/events"><ArrowLeft size={16} aria-hidden="true" /> Back to events</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-bg px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <Link className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent underline underline-offset-4" href="/events"><ArrowLeft size={16} aria-hidden="true" /> All events</Link>
        <header className="border-b border-border pb-7 pt-7">
          <p className="eb">{event.category.replace("_", " ")} · {site.name}</p>
          <h1 className="serif mt-3 text-4xl font-semibold leading-tight sm:text-6xl">{pickText(event.title, "en")}</h1>
          {event.title.te && <Te className="mt-2 text-lg text-muted">{event.title.te}</Te>}
          {gallery && initialFestival && Date.parse(initialFestival.endsAt) < now.getTime() && (
            <a className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent underline underline-offset-4" href={gallery} target="_blank" rel="noopener noreferrer">
              Photo Gallery Archive <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          )}
        </header>
        <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <section className="order-2 min-w-0 lg:col-span-8 lg:order-1" aria-label="Event information">
            <div id="event-tablist" className="scroll-mt-24">
              <Tabs
                tabs={availableTabs.map((tab) => ({ id: tab.toLowerCase(), label: tab }))}
                value={activeTab.toLowerCase()}
                onChange={(value) => {
                  const selected = availableTabs.find((tab) => tab.toLowerCase() === value);
                  if (selected) setActiveTab(selected);
                }}
                label="Event information"
              />
            </div>
            <section aria-labelledby={`tab-${activeTab.toLowerCase()}`} className="min-h-72 py-7" id={`panel-${activeTab.toLowerCase()}`} role="tabpanel" tabIndex={0}>
              {activeTab === "Overview" && <Overview event={event} />}
              {activeTab === "Register" && <RegistrationPanel event={event} now={now} seats={initialSeats} />}
              {activeTab === "Teams" && <TeamsPanel teams={initialTeamSet?.teams} />}
              {activeTab === "Results" && <ResultsPanel result={initialResult} />}
            </section>
          </section>
          <EventSummary
            event={event}
            now={now}
            seats={initialSeats}
            onRegister={() => {
              setActiveTab("Register");
              window.location.hash = "register";
            }}
          />
        </div>
      </div>
    </main>
  );
}
