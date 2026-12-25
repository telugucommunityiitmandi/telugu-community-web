"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowUpRight, CalendarPlus, Copy } from "lucide-react";
import type { AcademicYear, FestivalEvent, Registration, SkillLevel, Team } from "@/lib/types";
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
import { useLiveDemoData } from "@/lib/data";
import { buildIcs, googleCalendarUrl } from "@/lib/ics";
import { pickText } from "@/lib/lang";
import { isFull, seatsTaken } from "@/lib/seats";
import { safeHttpUrl } from "@/lib/safe-url";
import { formatIST, getEventDisplayStatus, isEventRegistrationOpen, isWindowOpen } from "@/lib/time";
import { useNow } from "@/lib/use-now";
import { site } from "@/config/site";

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

function StatusBadge({ event, now }: { event: FestivalEvent; now: Date }) {
  const status = getEventDisplayStatus(event, now);
  const label = event.manualStatus === "cancelled"
    ? "Cancelled"
    : status.computed === "live"
      ? "Live Now"
      : status.computed === "completed"
        ? "Completed"
        : "Upcoming";
  const manual = event.manualStatus === "delayed" ? "Delayed"
    : event.manualStatus === "rescheduled" ? "Rescheduled" : null;
  return (
    <div className="flex flex-wrap gap-2 text-sm font-semibold">
      <span className="inline-flex min-h-9 items-center border border-[var(--bd)] bg-[var(--sf)] px-3">{label}</span>
      {manual && <span className="inline-flex min-h-9 items-center border border-[var(--gd)] px-3">{manual}</span>}
    </div>
  );
}

function StatusBanner({ event, now }: { event: FestivalEvent; now: Date }) {
  const status = getEventDisplayStatus(event, now);
  if (!status.showBanner) return null;
  return (
    <div className="mt-5 border-l-4 border-[var(--ac)] bg-[var(--sf)] p-4 text-sm leading-6">
      <strong className="mr-2">{event.manualStatus === "cancelled" ? "Cancelled" : event.manualStatus === "delayed" ? "Delayed" : "Rescheduled"}</strong>
      {event.statusNote ? pickText(event.statusNote, "en") : "Please check this page for the latest event details."}
    </div>
  );
}

function ActionMessage({ children, error = false }: { children: string; error?: boolean }) {
  return <p className={`mt-3 text-sm ${error ? "text-[var(--ac)]" : "text-[var(--mu)]"}`} role={error ? "alert" : "status"}>{children}</p>;
}

function CalendarActions({ event }: { event: FestivalEvent }) {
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

function Overview({ event, now }: { event: FestivalEvent; now: Date }) {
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
      <StatusBanner event={event} now={now} />
    </div>
  );
}

function RegistrationWindow({ event, now }: { event: FestivalEvent; now: Date }) {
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

function PaymentDetails({ event, registration, viewerId, ctx }: {
  event: FestivalEvent;
  registration: Registration;
  viewerId: string | null;
  ctx: { viewer: ReturnType<typeof useLiveDemoData>["state"]["viewer"]; now: string };
}) {
  const [utr, setUtr] = useState("");
  const [message, setMessage] = useState("");
  const payment = registration.payment;
  if (!event.payment || !payment) return null;
  const isOwner = registration.userId === viewerId;
  if (!isOwner) return <p className="mt-4 text-sm text-[var(--mu)]">The team captain handles registration and payment.</p>;
  const shortCode = registration.id.split("-").pop() ?? registration.id;
  const upiLink = `upi://pay?${new URLSearchParams({
    pa: payment.payeeUpiId,
    pn: event.payment.payeeName,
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
      <p className="mt-2 text-lg font-semibold">₹{payment.amountInr} <span className="text-sm font-normal text-[var(--mu)]">to {event.payment.payeeName}</span></p>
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
          <label className="grid gap-1 text-sm font-medium">
            12-digit UTR
            <input
              className="min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-3 font-normal"
              inputMode="numeric"
              maxLength={12}
              pattern="[0-9]{12}"
              value={utr}
              onChange={(event) => setUtr(event.target.value.replace(/\D/g, "").slice(0, 12))}
            />
          </label>
          <button className="btn bo min-h-11 px-4 py-2.5 text-sm" disabled={!/^\d{12}$/.test(utr)} onClick={submit} type="button">Submit UTR</button>
        </div>
      ) : null}
      {message && <ActionMessage error={message.startsWith("Could not") || message.includes("already used")}>{message}</ActionMessage>}
    </section>
  );
}

function Capacity({ event, now }: { event: FestivalEvent; now: Date }) {
  const { state } = useLiveDemoData();
  if (event.registration.mode === "none" || event.registration.mode === "external" || event.registration.maxCapacity === null) return null;
  const taken = seatsTaken(event, state.registrations, now);
  const cap = event.registration.maxCapacity;
  const full = taken >= cap;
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

function RegisterPanel({ event, now }: { event: FestivalEvent; now: Date }) {
  const { state, hydrated } = useLiveDemoData();
  const viewer = state.viewer;
  const [year, setYear] = useState<AcademicYear>(viewer.year ?? "Y1");
  const [skill, setSkill] = useState<SkillLevel>(1);
  const [playingRole, setPlayingRole] = useState("Player");
  const [teamName, setTeamName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [message, setMessage] = useState("");
  const ctx = { viewer, now: now.toISOString() };
  const mode = event.registration.mode;
  const ownedRegistration = state.registrations.find((registration) =>
    registration.eventId === event.id && registration.userId === viewer.id && registration.status === "active",
  );
  const teamSet = state.teamSets.find((item) => item.eventId === event.id);
  const myTeam = teamSet?.teams.find((team) => team.members.some((member) => member.userId === viewer.id));
  const registration = ownedRegistration;
  const open = isEventRegistrationOpen(event, now);
  const full = isFull(event, state.registrations, now);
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
        <Capacity event={event} now={now} />
      )}
      {mode === "self_teams" && myTeam ? (
        <div className="mt-5 border border-[var(--bd)] bg-[var(--sf)] p-5" data-lenis-prevent>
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
          {registration && <PaymentDetails event={event} registration={registration} viewerId={viewer.id} ctx={ctx} />}
          {message && <ActionMessage error={message.toLowerCase().includes("could not") || message.includes("closed") || message.includes("already") || message.includes("at least")}>{message}</ActionMessage>}
        </div>
      ) : mode === "self_teams" ? (
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <form className="border border-[var(--bd)] bg-[var(--sf)] p-5" onSubmit={(event) => { event.preventDefault(); create(); }}>
            <h3 className="serif text-2xl font-semibold">Create a team</h3>
            <p className="mt-1 text-sm leading-6 text-[var(--mu)]">You’ll be the captain. Share the 6-character code with teammates; they join with their own demo student account.</p>
            <label className="mt-4 grid gap-1 text-sm font-medium">
              Team name
              <input className="min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-3 font-normal" maxLength={50} minLength={2} required value={teamName} onChange={(event) => setTeamName(event.target.value)} />
            </label>
            <button className="btn bp mt-4 min-h-11 px-4 py-2.5 text-sm" disabled={!open || full} type="submit">Create team</button>
          </form>
          <form className="border border-[var(--bd)] bg-[var(--sf)] p-5" onSubmit={(event) => { event.preventDefault(); join(); }}>
            <h3 className="serif text-2xl font-semibold">Join a team</h3>
            <p className="mt-1 text-sm leading-6 text-[var(--mu)]">Enter the code shared by the captain. No one else’s email is needed.</p>
            <label className="mt-4 grid gap-1 text-sm font-medium">
              6-character join code
              <input className="min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-3 uppercase tracking-widest" maxLength={6} minLength={6} required value={joinCode} onChange={(event) => setJoinCode(event.target.value.toUpperCase())} />
            </label>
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
              <Capacity event={event} now={now} />
              <div className="mt-4 flex flex-wrap items-end gap-4">
                <label className="grid gap-1 text-sm font-medium">
                  Academic year
                  <select className="min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-3" value={year} onChange={(event) => setYear(event.target.value as AcademicYear)}>
                    {years.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                {mode === "core_teams" && (
                  <>
                    <label className="grid gap-1 text-sm font-medium">
                      Skill (1–3)
                      <select className="min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-3" value={skill} onChange={(event) => setSkill(Number(event.target.value) as SkillLevel)}>
                        {skillLevels.map((item) => <option key={item} value={item}>{item}</option>)}
                      </select>
                    </label>
                    <label className="grid gap-1 text-sm font-medium">
                      Playing role
                      <select className="min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-3" value={playingRole} onChange={(event) => setPlayingRole(event.target.value)}>
                        {playingRoles.map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </label>
                  </>
                )}
                <button className="btn bp min-h-11 px-4 py-2.5 text-sm" disabled={!open || full} onClick={submit} type="button">{full ? "Full" : "Register"}</button>
              </div>
            </div>
          )}
          {registration?.payment && <PaymentDetails event={event} registration={registration} viewerId={viewer.id} ctx={ctx} />}
        </>
      )}
      {message && !(mode === "self_teams" && myTeam) && <ActionMessage error={message.toLowerCase().includes("already") || message.toLowerCase().includes("closed") || message.toLowerCase().includes("full")}>{message}</ActionMessage>}
    </div>
  );
}

function TeamsPanel({ teams, event }: { teams: Team[] | undefined; event: FestivalEvent }) {
  if (!teams?.length) return <p className="border-l-4 border-[var(--gd)] bg-[var(--sf)] p-4">Teams will be published after registration closes.</p>;
  return (
    <div className="space-y-5">
      {teams.filter((team) => team.kind === "core" || team.kind === "self").map((team) => (
        <article className="border border-[var(--bd)] bg-[var(--sf)] p-5" key={team.id}>
          <h3 className="serif text-2xl font-semibold">{team.name}</h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {team.members.map((member) => <li className="border-t border-[var(--bd)] py-2 text-sm" key={member.userId}>{member.name} <span className="text-[var(--mu)]">· {member.year}</span></li>)}
          </ul>
        </article>
      ))}
      <span className="sr-only">{event.id}</span>
    </div>
  );
}

function ResultsPanel({ result }: { result: ReturnType<typeof useLiveDemoData>["state"]["results"][number] | undefined }) {
  if (!result?.published) return <p className="border-l-4 border-[var(--gd)] bg-[var(--sf)] p-4">Results have not been published yet.</p>;
  return (
    <div>
      {result.summary && <p className="mb-5 leading-7 text-[var(--mu)]">{pickText(result.summary, "en")}</p>}
      <ol className="divide-y divide-[var(--bd)] border-y border-[var(--bd)]">
        {result.placements.map((placement) => (
          <li className="grid min-h-14 grid-cols-[3rem_1fr_auto] items-center gap-3" key={`${placement.rank}-${placement.label}`}>
            <span className="serif text-2xl text-[var(--ac)]">#{placement.rank}</span>
            <span className="font-semibold">{placement.label}</span>
            {placement.score && <span className="text-sm text-[var(--mu)]">{placement.score}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function EventDetailClient({ id }: { id: string }) {
  const { state, hydrated } = useLiveDemoData();
  const now = useNow();
  const event = state.events.find((item) => item.id === id && item.deletedAt === null);
  const festival = state.festivals.find((item) => item.id === event?.festivalId && item.deletedAt === null);
  const gallery = safeHttpUrl(festival?.galleryUrl);
  const publishedSet = state.teamSets.find((set) => set.eventId === id && set.published);
  const result = state.results.find((item) => item.eventId === id && item.published);
  const admin = state.viewer.role === "admin";
  const availableTabs: Tab[] = [
    "Overview",
    "Register",
    ...(event?.registration.mode === "core_teams" || event?.registration.mode === "self_teams" ? ["Teams" as const] : []),
    ...(result || admin ? ["Results" as const] : []),
  ];
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = availableTabs.indexOf(activeTab);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % availableTabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + availableTabs.length) % availableTabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = availableTabs.length - 1;
    else return;
    event.preventDefault();
    setActiveTab(availableTabs[next]);
    document.getElementById(`event-tab-${availableTabs[next].toLowerCase()}`)?.focus();
  };

  if (!hydrated || !now) {
    return <main className="min-h-[65vh] bgp px-5 py-20 sm:px-8 lg:px-12"><p className="mx-auto max-w-4xl text-[var(--mu)]">Loading event details…</p></main>;
  }
  if (!event) {
    return (
      <main className="min-h-[65vh] bgp px-5 py-20 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <p className="eb">Event not found</p>
          <h1 className="serif mt-3 text-4xl font-semibold">This event is no longer available.</h1>
          <Link className="btn bo mt-6 min-h-11 px-4 py-2.5 text-sm" href="/events"><ArrowLeft size={16} aria-hidden="true" /> Back to events</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bgp px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
      <div className="mx-auto max-w-5xl">
        <Link className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--ac)] underline underline-offset-4" href="/events"><ArrowLeft size={16} aria-hidden="true" /> All events</Link>
        <header className="border-b border-[var(--bd)] pb-7 pt-7">
          <p className="eb">{event.category.replace("_", " ")} · {site.name}</p>
          <h1 className="serif mt-3 text-4xl font-semibold leading-tight sm:text-6xl">{pickText(event.title, "en")}</h1>
          {event.title.te && <p className="te mt-2 text-lg text-[var(--mu)] [letter-spacing:0] [line-height:1.6]">{event.title.te}</p>}
          <p className="mt-3 text-sm text-[var(--mu)]">Last updated by {event.updatedBy.name} · {formatIST(event.updatedAt)}</p>
          {gallery && festival && Date.parse(festival.endsAt) < now.getTime() && (
            <a className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[var(--ac)] underline underline-offset-4" href={gallery} target="_blank" rel="noopener noreferrer">
              Photo Gallery Archive <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          )}
          <div className="mt-5"><StatusBadge event={event} now={now} /></div>
          <StatusBanner event={event} now={now} />
        </header>
        <div className="mt-7 border-b border-[var(--bd)]" role="tablist" aria-label="Event information">
          <div className="flex gap-1 overflow-x-auto" data-lenis-prevent>
            {availableTabs.map((tab) => (
              <button
                aria-controls={`event-panel-${tab.toLowerCase()}`}
                aria-selected={activeTab === tab}
                className={`min-h-12 shrink-0 border-b-2 px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gd)] ${activeTab === tab ? "border-[var(--ac)] text-[var(--ac)]" : "border-transparent text-[var(--mu)]"}`}
                id={`event-tab-${tab.toLowerCase()}`}
                key={tab}
                onClick={() => setActiveTab(tab)}
                onKeyDown={onTabKeyDown}
                role="tab"
                tabIndex={activeTab === tab ? 0 : -1}
                type="button"
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <section
          aria-labelledby={`event-tab-${activeTab.toLowerCase()}`}
          className="min-h-72 py-7"
          id={`event-panel-${activeTab.toLowerCase()}`}
          role="tabpanel"
          tabIndex={0}
        >
          {activeTab === "Overview" && <Overview event={event} now={now} />}
          {activeTab === "Register" && <RegisterPanel key={state.viewer.id ?? "guest"} event={event} now={now} />}
          {activeTab === "Teams" && <TeamsPanel teams={publishedSet?.teams} event={event} />}
          {activeTab === "Results" && <ResultsPanel result={result} />}
        </section>
      </div>
    </main>
  );
}
