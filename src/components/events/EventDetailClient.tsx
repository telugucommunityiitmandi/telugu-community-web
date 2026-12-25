"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, CalendarPlus, Copy } from "lucide-react";
import type {
  AcademicYear,
  PaymentConfig,
  PublicEventResult,
  PublicFestival,
  PublicFestivalEvent,
  PublicTeam,
  PublicTeamSet,
  Registration,
  SeatSnapshot,
  SkillLevel,
  Viewer,
} from "@/lib/types";
import {
  createSelfTeam,
  joinTeamByCode,
  leaveTeam,
  lockJoinCode,
  registerIndividual,
  removeTeamMember,
  rotateJoinCode,
  submitUtr,
  withdrawRegistration,
  withdrawTeam,
} from "@/lib/demo/actions";
import { useDemoState, useHydrated } from "@/lib/demo/store";
import { isDemo, useViewer } from "@/lib/seams/viewer";
import {
  toPublicEvent,
  toPublicEventResult,
  toPublicFestival,
  toPublicTeamSet,
} from "@/lib/public";
import { buildIcs, googleCalendarUrl } from "@/lib/ics";
import { pickText } from "@/lib/lang";
import { isFull, seatsTaken } from "@/lib/seats";
import { safeHttpUrl } from "@/lib/safe-url";
import { formatIST, getEffectiveTimes, getEventDisplayStatus, isEventRegistrationOpen, isWindowOpen } from "@/lib/time";
import { useNow } from "@/lib/use-now";
import { site } from "@/config/site";
import { Field, Input, Select } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { Tabs } from "@/components/ui/Tabs";
import { Te } from "@/components/ui/Te";
import { ordinal } from "@/lib/labels";

const PaymentQr = dynamic(() => import("@/components/events/PaymentQr"), { ssr: false });
type Tab = "Overview" | "Register" | "Teams" | "Results";
const years: AcademicYear[] = ["Y1", "Y2", "Y3", "Y4", "PG"];
const skillLevels: SkillLevel[] = [1, 2, 3];
const playingRoles = ["Player", "Captain", "Substitute"];
const paymentLabels: Record<string, string> = {
  awaiting_utr: "Awaiting UTR",
  pending_verification: "Pending verification",
  verified: "Verified",
  rejected: "Rejected",
  refund_pending: "Refund pending",
  refunded: "Refunded",
  not_required: "No payment required",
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

function ActionMessage({ children, error = false }: { children: string; error?: boolean }) {
  return <p className={`mt-3 text-sm ${error ? "text-[var(--ac)]" : "text-[var(--mu)]"}`} role={error ? "alert" : "status"}>{children}</p>;
}

function CalendarActions({ event }: { event: PublicFestivalEvent }) {
  const [message, setMessage] = useState("");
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
    setMessage("Calendar file downloaded.");
  };
  return (
    <div className="mt-7 border-t border-[var(--bd)] pt-5">
      <p className="eb">Keep the date</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button className="btn bp min-h-11 px-4 py-2.5 text-sm" onClick={download} type="button">
          <CalendarPlus size={17} aria-hidden="true" /> Add to calendar (.ics)
        </button>
        <a className="btn bo min-h-11 px-4 py-2.5 text-sm" href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer">
          Add to Google Calendar <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <p className="mt-3 text-xs text-[var(--mu)]">{calendarNote}</p>
      {message && <ActionMessage>{message}</ActionMessage>}
    </div>
  );
}

function Overview({ event }: { event: PublicFestivalEvent }) {
  return (
    <div>
      <p className="max-w-3xl text-base leading-7 text-[var(--mu)]">{pickText(event.description, "en")}</p>
      <div className="mt-6 grid gap-5 border-y border-[var(--bd)] py-5 sm:grid-cols-2">
        <div>
          <p className="eb">When &amp; where</p>
          <p className="mt-2 leading-6">{formatIST(event.overrideStartsAt ?? event.startsAt)} – {formatIST(event.overrideEndsAt ?? event.endsAt)}</p>
          <p className="mt-1 text-[var(--mu)]">{pickText(event.venue, "en")}</p>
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

function RegistrationWindow({ event, now }: { event: PublicFestivalEvent; now: Date }) {
  if (event.manualStatus === "cancelled") return <p className="text-sm text-[var(--ac)]">Registration is closed for this cancelled event.</p>;
  if (event.registration.mode === "none" || event.registration.mode === "external") return null;
  const config = event.registration;
  const open = isWindowOpen(config, now);
  if (config.override === "open" && open) return <p className="text-sm text-[var(--mu)]">Registration is open.</p>;
  if (config.override === "closed" || (!open && Date.parse(config.closesAt) <= now.getTime())) {
    return <p className="text-sm text-[var(--mu)]">Closed</p>;
  }
  if (!open) return <p className="text-sm text-[var(--mu)]">Opens on {formatIST(config.opensAt, { dateStyle: "long" })}</p>;
  return <p className="text-sm text-[var(--mu)]">Closes on {formatIST(config.closesAt, { dateStyle: "long" })}</p>;
}

function PaymentDetails({ event, demoPayment, registration, viewerId, ctx }: {
  event: PublicFestivalEvent;
  demoPayment: PaymentConfig | null;
  registration: Registration;
  viewerId: string | null;
  ctx: { viewer: Viewer; now: string };
}) {
  const [utr, setUtr] = useState("");
  const [message, setMessage] = useState("");
  const payment = registration.payment;
  if (!event.payment || !demoPayment || !payment) return null;
  const isOwner = registration.userId === viewerId;
  if (!isOwner) return <p className="mt-4 text-sm text-[var(--mu)]">The team captain handles registration and payment.</p>;
  const shortCode = registration.id.split("-").pop() ?? registration.id;
  const upiLink = `upi://pay?${new URLSearchParams({
    pa: payment.payeeUpiId,
    pn: demoPayment.payeeName,
    am: String(payment.amountInr),
    cu: "INR",
    tn: shortCode,
  }).toString()}`;
  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(payment.payeeUpiId);
      setMessage("UPI ID copied.");
    } catch {
      setMessage("Could not copy the UPI ID. Please copy it manually.");
    }
  };
  const submit = () => {
    const result = submitUtr(ctx, { registrationId: registration.id, utr });
    setMessage(result.ok ? "UTR submitted for verification." : result.message);
    if (result.ok) setUtr("");
  };

  return (
    <section className="mt-6 border-t border-[var(--bd)] pt-5">
      <p className="eb">Payment</p>
      <p className="mt-2 text-lg font-semibold">₹{payment.amountInr} <span className="text-sm font-normal text-[var(--mu)]">to {demoPayment.payeeName}</span></p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <a className="btn bp min-h-11 px-4 py-2.5 text-sm" href={upiLink}>Pay with UPI</a>
        <button className="min-h-11 border border-[var(--bd)] px-4 text-sm font-semibold" onClick={copyUpi} type="button">
          <Copy size={15} className="mr-1 inline" aria-hidden="true" /> Copy UPI ID
        </button>
        <span className="text-sm text-[var(--mu)]">{paymentLabels[payment.status]}</span>
      </div>
      <p className="mt-2 break-all text-sm text-[var(--mu)]">{payment.payeeUpiId}</p>
      <div className="mt-4 hidden md:block">
        <PaymentQr value={upiLink} />
      </div>
      {payment.status === "awaiting_utr" || payment.status === "rejected" ? (
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <Field label="12-digit UTR">
            <Input
              inputMode="numeric"
              maxLength={12}
              pattern="[0-9]{12}"
              value={utr}
              onChange={(event) => setUtr(event.target.value.replace(/\D/g, "").slice(0, 12))}
            />
          </Field>
          <button className="btn bo min-h-11 px-4 py-2.5 text-sm" disabled={!/^\d{12}$/.test(utr)} onClick={submit} type="button">Submit UTR</button>
        </div>
      ) : null}
      {message && <ActionMessage error={message.startsWith("Could not") || message.includes("already used")}>{message}</ActionMessage>}
    </section>
  );
}

function Capacity({
  event,
  now,
  initialSeats,
  demoEvent,
}: {
  event: PublicFestivalEvent;
  now: Date;
  initialSeats: SeatSnapshot | null;
  demoEvent: ReturnType<typeof useDemoState>["events"][number] | undefined;
}) {
  const state = useDemoState();
  if (event.registration.mode === "none" || event.registration.mode === "external" || event.registration.maxCapacity === null) return null;
  const snapshot = isDemo && demoEvent
    ? {
        taken: seatsTaken(demoEvent, state.registrations, now),
        capacity: event.registration.maxCapacity,
        full: isFull(demoEvent, state.registrations, now),
      }
    : initialSeats;
  const taken = snapshot?.taken ?? 0;
  const cap = event.registration.maxCapacity;
  const full = snapshot?.full ?? false;
  return (
    <div className="mt-4">
      <div className="flex justify-between text-sm">
        <span>Capacity</span>
        <span>{full ? "Full" : `${taken} / ${cap} seats`}</span>
      </div>
      <div className="mt-2 h-2 bg-[var(--sf)]" role="progressbar" aria-label="Registration capacity" aria-valuemin={0} aria-valuemax={cap} aria-valuenow={Math.min(taken, cap)}>
        <div className={`h-full ${full ? "bg-[var(--ac)]" : "bg-[var(--gd)]"}`} style={{ width: `${Math.min(100, (taken / cap) * 100)}%` }} />
      </div>
    </div>
  );
}

function RegisterPanel({
  event,
  now,
  initialSeats,
  demoEvent,
}: {
  event: PublicFestivalEvent;
  now: Date;
  initialSeats: SeatSnapshot | null;
  demoEvent: ReturnType<typeof useDemoState>["events"][number] | undefined;
}) {
  const state = useDemoState();
  const hydrated = useHydrated();
  const currentViewer = useViewer();
  const viewer = isDemo ? state.viewer : currentViewer;
  const [year, setYear] = useState<AcademicYear>(viewer.year ?? "Y1");
  const [skill, setSkill] = useState<SkillLevel>(1);
  const [playingRole, setPlayingRole] = useState("Player");
  const [teamName, setTeamName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [message, setMessage] = useState("");
  const ctx = { viewer, now: now.toISOString() };
  const mode = event.registration.mode;
  const ownedRegistration = isDemo ? state.registrations.find((registration) =>
    registration.eventId === event.id && registration.userId === viewer.id && registration.status === "active",
  ) : undefined;
  const teamSet = isDemo ? state.teamSets.find((item) => item.eventId === event.id) : undefined;
  const myTeam = teamSet?.teams.find((team) => team.members.some((member) => member.userId === viewer.id));
  const registration = ownedRegistration;
  const open = isEventRegistrationOpen(event, now);
  const full = Boolean(demoEvent && isDemo && isFull(demoEvent, state.registrations, now));
  const submit = () => {
    const result = registerIndividual(ctx, {
      eventId: event.id,
      year,
      skill: mode === "core_teams" ? skill : null,
      playerRole: mode === "core_teams" ? playingRole : null,
    });
    setMessage(result.ok ? "You’re registered." : result.message);
  };

  if (mode === "none") return <p className="border-l-4 border-[var(--gd)] bg-[var(--sf)] p-4">No registration needed.</p>;
  if (mode === "external") {
    const candidateUrl = safeHttpUrl(event.registration.externalUrl);
    const url = candidateUrl && !candidateUrl.includes("your-") ? candidateUrl : null;
    return (
      <div>
        {url ? (
          <a className="btn bp min-h-11 px-4 py-2.5 text-sm" href={url} target="_blank" rel="noopener noreferrer">
            Register via Google Form <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        ) : <p className="text-[var(--mu)]">The registration link is not available yet.</p>}
        <p className="mt-3 text-sm text-[var(--mu)]">This registration is tracked outside this site.</p>
      </div>
    );
  }
  if (!isDemo) {
    return (
      <div className="space-y-4">
        <RegistrationWindow event={event} now={now} />
        <Capacity event={event} now={now} initialSeats={initialSeats} demoEvent={undefined} />
        {event.payment && <p className="text-sm font-semibold">Fee: ₹{event.payment.amountInr}</p>}
        <Notice tone="info">
          Sign-ups are being connected.
          {/* [DEV-PLACEHOLDER] remove in Prompt 4 */}
        </Notice>
      </div>
    );
  }
  if (!hydrated || viewer.role === "guest") {
    return (
      <>
        <RegistrationWindow event={event} now={now} />
        <p className="mt-4 border-l-4 border-[var(--gd)] bg-[var(--sf)] p-4">Sign in to register for this event.</p>
      </>
    );
  }
  const join = () => {
    const result = joinTeamByCode(ctx, { eventId: event.id, joinCode });
    setMessage(result.ok ? "You joined the team." : result.message);
    if (result.ok) setJoinCode("");
  };
  const create = () => {
    const result = createSelfTeam(ctx, { eventId: event.id, teamName });
    setMessage(result.ok ? `Team created. Join code: ${result.data.joinCode}` : result.message);
    if (result.ok) setTeamName("");
  };
  const captain = myTeam?.captainUserId === viewer.id;

  return (
    <div>
      <RegistrationWindow event={event} now={now} />
      {mode === "self_teams" && (
        <Capacity event={event} now={now} initialSeats={initialSeats} demoEvent={demoEvent} />
      )}
      {mode === "self_teams" && myTeam ? (
        <div className="mt-5 border border-[var(--bd)] bg-[var(--sf)] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eb">Your team</p>
              <h3 className="serif mt-1 text-2xl font-semibold">{myTeam.name}</h3>
              <p className="mt-1 text-sm text-[var(--mu)]">
                {myTeam.members.length} / {event.registration.mode === "self_teams" ? event.registration.maxTeamSize : 0} members
                {event.registration.mode === "self_teams" && myTeam.members.length < event.registration.minTeamSize
                  ? ` · Needs ${event.registration.minTeamSize - myTeam.members.length} more to meet the minimum`
                  : ""}
              </p>
            </div>
            {captain && !myTeam.joinCodeLocked && myTeam.joinCode && <code className="border border-[var(--bd)] bg-[var(--bg)] px-3 py-2 text-lg tracking-widest">{myTeam.joinCode}</code>}
            {captain && myTeam.joinCodeLocked && <span className="text-sm text-[var(--mu)]">Join code locked</span>}
          </div>
          <ul className="mt-4 divide-y divide-[var(--bd)] border-y border-[var(--bd)]">
            {myTeam.members.map((member) => (
              <li className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm" key={member.userId}>
                <span>{member.name} <span className="text-[var(--mu)]">· {member.year}{member.userId === myTeam.captainUserId ? " · Captain" : ""}</span></span>
                {captain && member.userId !== viewer.id && open && (
                  <button className="min-h-11 px-3 text-[var(--ac)] underline underline-offset-2" onClick={() => {
                    const result = removeTeamMember(ctx, { eventId: event.id, teamId: myTeam.id, memberUserId: member.userId });
                    setMessage(result.ok ? "Member removed." : result.message);
                  }} type="button">Remove</button>
                )}
              </li>
            ))}
          </ul>
          {captain ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {!myTeam.joinCodeLocked && (
                <>
                  <button className="min-h-11 border border-[var(--bd)] px-3 text-sm font-semibold" onClick={async () => {
                    if (!myTeam.joinCode) return;
                    try {
                      await navigator.clipboard.writeText(myTeam.joinCode);
                      setMessage("Join code copied.");
                    } catch {
                      setMessage("Could not copy the join code.");
                    }
                  }} type="button">Copy code</button>
                  <button className="min-h-11 border border-[var(--bd)] px-3 text-sm font-semibold" onClick={async () => {
                    const shareText = `${site.name} team ${myTeam.name} join code: ${myTeam.joinCode}`;
                    try {
                      if (navigator.share) await navigator.share({ title: "Join my event team", text: shareText });
                      else await navigator.clipboard.writeText(shareText);
                      setMessage("Team invite shared.");
                    } catch {
                      setMessage("Could not share the invite.");
                    }
                  }} type="button">Share</button>
                  <button className="min-h-11 border border-[var(--bd)] px-3 text-sm font-semibold" onClick={() => {
                    const result = rotateJoinCode(ctx, { eventId: event.id, teamId: myTeam.id });
                    setMessage(result.ok ? "Join code rotated." : result.message);
                  }} type="button">Rotate code</button>
                  <button className="min-h-11 border border-[var(--bd)] px-3 text-sm font-semibold" onClick={() => {
                    const result = lockJoinCode(ctx, { eventId: event.id, teamId: myTeam.id });
                    setMessage(result.ok ? "Join code locked." : result.message);
                  }} type="button">Lock code</button>
                </>
              )}
              {open && <button className="min-h-11 border border-[var(--ac)] px-3 text-sm font-semibold text-[var(--ac)]" onClick={() => {
                const result = withdrawTeam(ctx, { eventId: event.id, teamId: myTeam.id });
                setMessage(result.ok ? "Team withdrawn." : result.message);
              }} type="button">Withdraw team</button>}
            </div>
          ) : open ? (
            <button className="mt-4 min-h-11 border border-[var(--ac)] px-4 font-semibold text-[var(--ac)]" onClick={() => {
              const result = leaveTeam(ctx, { eventId: event.id, teamId: myTeam.id });
              setMessage(result.ok ? "You left the team." : result.message);
            }} type="button">Leave team</button>
          ) : null}
          {registration && <PaymentDetails event={event} demoPayment={demoEvent?.payment ?? null} registration={registration} viewerId={viewer.id} ctx={ctx} />}
          {message && <ActionMessage error={message.toLowerCase().includes("could not") || message.includes("closed") || message.includes("already") || message.includes("at least")}>{message}</ActionMessage>}
        </div>
      ) : mode === "self_teams" ? (
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <form className="border border-[var(--bd)] bg-[var(--sf)] p-5" onSubmit={(event) => { event.preventDefault(); create(); }}>
            <h3 className="serif text-2xl font-semibold">Create a team</h3>
            <p className="mt-1 text-sm leading-6 text-[var(--mu)]">You’ll be the captain. Share the 6-character code with teammates; they join with their own demo student account.</p>
            <div className="mt-4">
              <Field label="Team name">
                <Input maxLength={50} minLength={2} required value={teamName} onChange={(event) => setTeamName(event.target.value)} />
              </Field>
            </div>
            <button className="btn bp mt-4 min-h-11 px-4 py-2.5 text-sm" disabled={!open || full} type="submit">Create team</button>
          </form>
          <form className="border border-[var(--bd)] bg-[var(--sf)] p-5" onSubmit={(event) => { event.preventDefault(); join(); }}>
            <h3 className="serif text-2xl font-semibold">Join a team</h3>
            <p className="mt-1 text-sm leading-6 text-[var(--mu)]">Enter the code shared by the captain. No one else’s email is needed.</p>
            <div className="mt-4">
              <Field label="6-character join code">
                <Input className="uppercase tracking-widest" maxLength={6} minLength={6} required value={joinCode} onChange={(event) => setJoinCode(event.target.value.toUpperCase())} />
              </Field>
            </div>
            <button className="btn bo mt-4 min-h-11 px-4 py-2.5 text-sm" disabled={!open || joinCode.length !== 6} type="submit">Join team</button>
          </form>
        </div>
      ) : (
        <>
          {registration ? (
            <div className="mt-5 border border-[var(--bd)] bg-[var(--sf)] p-5">
              <p className="font-semibold">You’re registered for this event.</p>
              {open && (
                <button className="mt-4 min-h-11 border border-[var(--ac)] px-4 font-semibold text-[var(--ac)]" onClick={() => {
                  const result = withdrawRegistration(ctx, { registrationId: registration.id });
                  setMessage(result.ok ? "Registration withdrawn." : result.message);
                }} type="button">Withdraw registration</button>
              )}
            </div>
          ) : (
            <div className="mt-5">
              <Capacity event={event} now={now} initialSeats={initialSeats} demoEvent={demoEvent} />
              <div className="mt-4 flex flex-wrap items-end gap-4">
                <Field label="Academic year">
                  <Select value={year} onChange={(event) => setYear(event.target.value as AcademicYear)}>
                    {years.map((item) => <option key={item} value={item}>{item}</option>)}
                  </Select>
                </Field>
                {mode === "core_teams" && (
                  <>
                    <Field label="Skill (1–3)">
                      <Select value={skill} onChange={(event) => setSkill(Number(event.target.value) as SkillLevel)}>
                        {skillLevels.map((item) => <option key={item} value={item}>{item}</option>)}
                      </Select>
                    </Field>
                    <Field label="Playing role">
                      <Select value={playingRole} onChange={(event) => setPlayingRole(event.target.value)}>
                        {playingRoles.map((item) => <option key={item}>{item}</option>)}
                      </Select>
                    </Field>
                  </>
                )}
                <button className="btn bp min-h-11 px-4 py-2.5 text-sm" disabled={!open || full} onClick={submit} type="button">{full ? "Full" : "Register"}</button>
              </div>
            </div>
          )}
          {registration?.payment && <PaymentDetails event={event} demoPayment={demoEvent?.payment ?? null} registration={registration} viewerId={viewer.id} ctx={ctx} />}
        </>
      )}
      {message && !(mode === "self_teams" && myTeam) && <ActionMessage error={message.toLowerCase().includes("already") || message.toLowerCase().includes("closed") || message.toLowerCase().includes("full")}>{message}</ActionMessage>}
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

function EventSummaryRail({ event, now, onRegister, initialSeats, demoEvent }: {
  event: PublicFestivalEvent;
  now: Date;
  onRegister: () => void;
  initialSeats: SeatSnapshot | null;
  demoEvent: ReturnType<typeof useDemoState>["events"][number] | undefined;
}) {
  const state = useDemoState();
  const currentViewer = useViewer();
  const viewer = isDemo ? state.viewer : currentViewer;
  const times = getEffectiveTimes(event);
  const registration = isDemo ? state.registrations.find((item) =>
    item.eventId === event.id
    && item.userId === viewer.id
    && item.status === "active",
  ) : undefined;
  const team = isDemo ? state.teamSets
    .find((item) => item.eventId === event.id)
    ?.teams.find((item) => item.members.some((member) => member.userId === viewer.id)) : undefined;
  const ownStatus = team?.captainUserId === viewer.id
    ? `Team captain · ${team.name}`
    : team
      ? `Team member · ${team.name}`
      : registration?.payment?.status === "awaiting_utr"
        ? "Awaiting UTR"
        : registration?.payment?.status === "verified"
          ? "Verified"
          : registration
            ? "Registered"
            : isDemo ? "Not registered" : viewer.role === "guest" ? "Sign in to see your status" : "Not connected";
  const capacity = event.registration.mode === "individual"
    || event.registration.mode === "core_teams"
    || event.registration.mode === "self_teams"
    ? event.registration.maxCapacity
    : null;
  const seatSnapshot = capacity !== null
    ? isDemo && demoEvent
      ? {
          taken: seatsTaken(demoEvent, state.registrations, now),
          full: isFull(demoEvent, state.registrations, now),
        }
      : initialSeats
    : null;
  const capacityTaken = seatSnapshot?.taken ?? 0;
  const full = seatSnapshot?.full ?? false;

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
          <div>
            <dt className="font-semibold">Venue</dt>
            <dd className="mt-1 text-muted">{pickText(event.venue, "en")}</dd>
          </div>
          {capacity !== null && (
            <div>
              <div className="flex justify-between gap-3">
                <dt className="font-semibold">Seats</dt>
                <dd className={full ? "font-semibold text-accent" : "text-muted"}>
                  {full ? "Full" : `${capacityTaken} / ${capacity} seats`}
                </dd>
              </div>
              <div
                className="mt-2 h-2 bg-surface"
                role="progressbar"
                aria-label="Registration capacity"
                aria-valuemin={0}
                aria-valuemax={capacity}
                aria-valuenow={Math.min(capacityTaken, capacity)}
              >
                <div
                  className={`h-full ${full ? "bg-accent" : "bg-gold"}`}
                  style={{ width: `${Math.min(100, (capacityTaken / capacity) * 100)}%` }}
                />
              </div>
            </div>
          )}
          <div>
            <dt className="font-semibold">Your status</dt>
            <dd className="mt-1 text-muted">{ownStatus}</dd>
          </div>
          <div>
            <dt className="font-semibold">Last updated</dt>
            <dd className="mt-1 text-muted">By {event.updatedByName} · {formatIST(event.updatedAt)}</dd>
          </div>
          {event.payment && (
            <div>
              <dt className="font-semibold">Fee</dt>
              <dd className="mt-1 text-muted">₹{event.payment.amountInr}</dd>
            </div>
          )}
        </dl>
        <button className="btn bp w-full px-4 py-2.5 text-sm" onClick={onRegister} type="button">
          Go to Register
        </button>
      </SurfaceCard>
    </aside>
  );
}

export default function EventDetailClient({
  id,
  initialEvent,
  initialFestival,
  initialTeamSet,
  initialResult,
  initialSeats,
}: {
  id: string;
  initialEvent: PublicFestivalEvent | null;
  initialFestival: PublicFestival | null;
  initialTeamSet: PublicTeamSet | null;
  initialResult: PublicEventResult | null;
  initialSeats: SeatSnapshot | null;
}) {
  const state = useDemoState();
  const hydrated = useHydrated();
  const viewer = useViewer();
  const now = useNow();
  const liveDemoEvent = isDemo && hydrated
    ? state.events.find((item) => item.id === id)
    : undefined;
  const demoEvent = liveDemoEvent?.deletedAt === null ? liveDemoEvent : undefined;
  const event = isDemo && hydrated
    ? demoEvent ? toPublicEvent(demoEvent) : null
    : initialEvent;
  const liveDemoFestival = isDemo && hydrated && event
    ? state.festivals.find((item) => item.id === event.festivalId)
    : undefined;
  const festival = liveDemoFestival?.deletedAt === null
    ? toPublicFestival(liveDemoFestival)
    : initialFestival;
  const gallery = safeHttpUrl(festival?.galleryUrl);
  const liveDemoTeamSet = isDemo && hydrated
    ? state.teamSets.find((set) => set.eventId === id && set.published)
    : undefined;
  const publishedSet = liveDemoTeamSet
    ? toPublicTeamSet(liveDemoTeamSet)
    : initialTeamSet;
  const liveDemoResult = isDemo && hydrated
    ? state.results.find((item) => item.eventId === id && item.published)
    : undefined;
  const result = liveDemoResult
    ? toPublicEventResult(liveDemoResult)
    : initialResult;
  const admin = (isDemo ? state.viewer.role : viewer.role) === "admin";
  const availableTabs: Tab[] = [
    "Overview",
    "Register",
    ...(event?.registration.mode === "core_teams" || event?.registration.mode === "self_teams" ? ["Teams" as const] : []),
    ...(result || admin ? ["Results" as const] : []),
  ];
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const availableTabKey = availableTabs.map((tab) => tab.toLowerCase()).join(",");

  useEffect(() => {
    const activateHashTab = () => {
      const tabId = window.location.hash.slice(1).toLowerCase();
      const tabIds = availableTabKey.split(",");
      if (!tabIds.includes(tabId) || tabId === "overview") return;
      const tabName: Record<string, Tab> = {
        register: "Register",
        teams: "Teams",
        results: "Results",
      };
      const nextTab = tabName[tabId];
      if (!nextTab) return;
      setActiveTab(nextTab);
      window.requestAnimationFrame(() => {
        document.getElementById("event-tablist")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    };

    activateHashTab();
    window.addEventListener("hashchange", activateHashTab);
    return () => window.removeEventListener("hashchange", activateHashTab);
  }, [availableTabKey]);

  if ((isDemo && !hydrated) || !now) {
    return <main className="min-h-[65vh] bg-bg px-5 py-20 sm:px-8 lg:px-12"><p className="mx-auto max-w-4xl text-muted">Loading event details…</p></main>;
  }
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
          {gallery && festival && Date.parse(festival.endsAt) < now.getTime() && (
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
            <section
              aria-labelledby={`tab-${activeTab.toLowerCase()}`}
              className="min-h-72 py-7"
              id={`panel-${activeTab.toLowerCase()}`}
              role="tabpanel"
              tabIndex={0}
            >
              {activeTab === "Overview" && <Overview event={event} />}
              {activeTab === "Register" && <RegisterPanel key={(isDemo ? state.viewer.id : viewer.id) ?? "guest"} event={event} now={now} initialSeats={initialSeats} demoEvent={demoEvent} />}
              {activeTab === "Teams" && <TeamsPanel teams={publishedSet?.teams} />}
              {activeTab === "Results" && <ResultsPanel result={result} />}
            </section>
          </section>
          <EventSummaryRail
            event={event}
            now={now}
            initialSeats={initialSeats}
            demoEvent={demoEvent}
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
