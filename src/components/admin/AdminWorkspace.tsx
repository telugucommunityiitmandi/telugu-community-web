"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  addCommitteeMember,
  adminRemoveTeamMember,
  adminSetRegistrationFlags,
  adminUpdateRegistration,
  adminWithdrawRegistration,
  approveAlumni,
  createEvent,
  createFestival,
  escalateComplaint,
  generateTeams,
  markComplaintRead,
  moveTeamMember,
  publishResult,
  publishTeams,
  recordExport,
  reassignCaptain,
  rejectAlumni,
  removeCommitteeMember,
  restoreEvent,
  restoreFestival,
  saveResult,
  setComplaintStatus,
  setCommitteeActive,
  setManualStatus,
  setWindowOverride,
  softDeleteEvent,
  softDeleteFestival,
  switchDemoViewer,
  updateEvent,
  updateFestival,
} from "@/lib/demo/actions";
import { listComplaintsFor } from "@/lib/demo/visibility";
import { useDemoState, useHydrated } from "@/lib/demo/store";
import { useViewer } from "@/lib/demo/viewer";
import { can } from "@/lib/demo/permissions";
import { balanceReport } from "@/lib/teams";
import { seatsTaken } from "@/lib/seats";
import { formatIST, istDateKey } from "@/lib/time";
import { toCsv } from "@/lib/csv";
import type {
  AcademicYear,
  ComplaintStatus,
  EventCategory,
  Festival,
  FestivalEvent,
  LocalizedText,
  ManualStatus,
  Placement,
  Registration,
  RegistrationConfig,
  TeamSet,
  TimeWindow,
  Viewer,
  VolunteerArea,
} from "@/lib/types";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
const years: AcademicYear[] = ["Y1", "Y2", "Y3", "Y4", "PG"];
const categories: EventCategory[] = ["game", "competition", "puja", "food", "cultural", "workshop", "other"];
const areas: VolunteerArea[] = ["decoration", "food", "games", "registration_desk", "any"];
const statuses: ComplaintStatus[] = ["new", "reviewing", "resolved", "dismissed"];
const tabs = [
  { id: "events", label: "Festivals & Events" },
  { id: "registrations", label: "Registrations & Check-In" },
  { id: "teams", label: "Teams & Results" },
  { id: "volunteers", label: "Volunteers & Community" },
  { id: "complaints", label: "Complaints Inbox" },
  { id: "committee", label: "Committee & Audit Log" },
] as const;
type TabId = (typeof tabs)[number]["id"];

function context(viewer: Viewer) {
  return { viewer, now: new Date().toISOString() };
}

function localDateTime(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

function utcDateTime(value: string): string {
  if (!value) return "";
  const instant = new Date(`${value}:00+05:30`);
  return Number.isFinite(instant.getTime()) ? instant.toISOString() : "";
}

function localized(en: string, te: string): LocalizedText {
  return te.trim() ? { en: en.trim(), te: te.trim() } : { en: en.trim() };
}

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function downloadCsv(filename: string, rows: readonly (readonly unknown[])[]): void {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function errorText<T>(result: { ok: true; data: T } | { ok: false; message: string }): string {
  return result.ok ? "" : result.message;
}

function ActionNotice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p role={error ? "alert" : "status"} className={`mt-3 text-sm ${error ? "text-[var(--ac)]" : "text-[var(--mu)]"}`}>{children}</p>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-sm font-semibold">{label}{children}</label>;
}

const inputClass = "mt-1 min-h-11 w-full border border-[var(--bd)] bg-[var(--bg)] px-3 text-sm font-normal text-[var(--tx)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac)]";
const buttonClass = "inline-flex min-h-11 items-center justify-center border border-[var(--bd)] px-3 text-sm font-semibold hover:border-[var(--ac)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac)] disabled:cursor-not-allowed disabled:opacity-50";

function DataTable({ children, label }: { children: ReactNode; label: string }) {
  return <div role="region" tabIndex={0} data-lenis-prevent className="mt-4 max-w-full overflow-x-auto border border-[var(--bd)]" aria-label={label}>{children}</div>;
}

function TableHead({ children }: { children: ReactNode }) {
  return <th className="sticky top-0 z-10 whitespace-nowrap border-b border-[var(--bd)] bg-[var(--sf)] px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide">{children}</th>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const modalRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    modalRef.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus();
  }, []);
  useEffect(() => {
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);
  function trapFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || !modalRef.current) return;
    const focusable = Array.from(modalRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    ));
    if (!focusable.length) return;
    if (event.shiftKey && document.activeElement === focusable[0]) {
      event.preventDefault();
      focusable[focusable.length - 1].focus();
    } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
      event.preventDefault();
      focusable[0].focus();
    }
  }
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 sm:p-6" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section ref={modalRef} role="dialog" aria-modal="true" aria-label={title} data-lenis-prevent onKeyDown={trapFocus} className="max-h-[92vh] w-full max-w-4xl overflow-y-auto border border-[var(--bd)] bg-[var(--bg)] p-5 shadow-2xl sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-[var(--bd)] pb-4">
          <h2 className="serif text-2xl font-semibold">{title}</h2>
          <button type="button" className={buttonClass} onClick={onClose}>Close</button>
        </div>
        {children}
      </section>
    </div>
  );
}

function EventEditor({
  existing,
  festivals,
  viewer,
  onClose,
}: {
  existing: FestivalEvent | null;
  festivals: Festival[];
  viewer: Viewer;
  onClose: () => void;
}) {
  const firstFestival = festivals.find((item) => item.deletedAt === null);
  const [festivalId, setFestivalId] = useState(existing?.festivalId ?? firstFestival?.id ?? "");
  const [title, setTitle] = useState(existing?.title.en ?? "");
  const [titleTe, setTitleTe] = useState(existing?.title.te ?? "");
  const [description, setDescription] = useState(existing?.description.en ?? "");
  const [descriptionTe, setDescriptionTe] = useState(existing?.description.te ?? "");
  const [rules, setRules] = useState(existing?.rules?.en ?? "");
  const [rulesTe, setRulesTe] = useState(existing?.rules?.te ?? "");
  const [eligibility, setEligibility] = useState(existing?.eligibility?.en ?? "");
  const [eligibilityTe, setEligibilityTe] = useState(existing?.eligibility?.te ?? "");
  const [venue, setVenue] = useState(existing?.venue.en ?? "North Campus, IIT Mandi");
  const [venueTe, setVenueTe] = useState(existing?.venue.te ?? "");
  const [category, setCategory] = useState<EventCategory>(existing?.category ?? "cultural");
  const [startsAt, setStartsAt] = useState(localDateTime(existing?.startsAt));
  const [endsAt, setEndsAt] = useState(localDateTime(existing?.endsAt));
  const [overrideStartsAt, setOverrideStartsAt] = useState(localDateTime(existing?.overrideStartsAt));
  const [overrideEndsAt, setOverrideEndsAt] = useState(localDateTime(existing?.overrideEndsAt));
  const [manualStatus, setManualStatusValue] = useState<ManualStatus | "">(existing?.manualStatus ?? "");
  const [statusNote, setStatusNote] = useState(existing?.statusNote?.en ?? "");
  const [statusNoteTe, setStatusNoteTe] = useState(existing?.statusNote?.te ?? "");
  const mode = existing?.registration.mode ?? "none";
  const [registrationMode, setRegistrationMode] = useState<RegistrationConfig["mode"]>(mode);
  const registration = existing?.registration;
  const [registrationOpen, setRegistrationOpen] = useState(localDateTime(registration && "opensAt" in registration ? registration.opensAt : null));
  const [registrationClose, setRegistrationClose] = useState(localDateTime(registration && "closesAt" in registration ? registration.closesAt : null));
  const [registrationOverride, setRegistrationOverride] = useState<TimeWindow["override"]>(registration && "override" in registration ? registration.override : "auto");
  const [capacity, setCapacity] = useState(registration && "maxCapacity" in registration && registration.maxCapacity !== null ? String(registration.maxCapacity) : "");
  const [externalUrl, setExternalUrl] = useState(registration?.mode === "external" ? registration.externalUrl : "");
  const [minTeamSize, setMinTeamSize] = useState(registration?.mode === "self_teams" ? String(registration.minTeamSize) : "2");
  const [maxTeamSize, setMaxTeamSize] = useState(registration?.mode === "self_teams" ? String(registration.maxTeamSize) : "5");
  const [paymentEnabled, setPaymentEnabled] = useState(Boolean(existing?.payment));
  const [amount, setAmount] = useState(existing?.payment ? String(existing.payment.amountInr) : "");
  const [payeeName, setPayeeName] = useState(existing?.payment?.payeeName ?? "Demo Community Collector");
  const [payeeUpiId, setPayeeUpiId] = useState(existing?.payment?.payeeUpiId ?? "demo.collector@upi");
  const [seatHoldHours, setSeatHoldHours] = useState(existing?.payment ? String(existing.payment.seatHoldHours) : "4");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const id = existing?.id ?? `${slugify(title)}-${crypto.randomUUID().slice(0, 8)}`;
    const reg: RegistrationConfig = registrationMode === "none"
      ? { mode: "none" }
      : registrationMode === "external"
        ? { mode: "external", externalUrl }
        : registrationMode === "self_teams"
          ? {
            mode: "self_teams",
            opensAt: utcDateTime(registrationOpen),
            closesAt: utcDateTime(registrationClose),
            override: registrationOverride,
            maxCapacity: capacity ? Number(capacity) : null,
            minTeamSize: Number(minTeamSize),
            maxTeamSize: Number(maxTeamSize),
          }
          : {
            mode: registrationMode,
            opensAt: utcDateTime(registrationOpen),
            closesAt: utcDateTime(registrationClose),
            override: registrationOverride,
            maxCapacity: capacity ? Number(capacity) : null,
          };
    const draft: FestivalEvent = {
      id,
      festivalId,
      title: localized(title, titleTe),
      description: localized(description, descriptionTe),
      category,
      venue: localized(venue, venueTe),
      startsAt: utcDateTime(startsAt),
      endsAt: utcDateTime(endsAt),
      rules: rules.trim() ? localized(rules, rulesTe) : null,
      eligibility: eligibility.trim() ? localized(eligibility, eligibilityTe) : null,
      manualStatus: manualStatus || null,
      statusNote: statusNote.trim() ? localized(statusNote, statusNoteTe) : null,
      overrideStartsAt: overrideStartsAt ? utcDateTime(overrideStartsAt) : null,
      overrideEndsAt: overrideEndsAt ? utcDateTime(overrideEndsAt) : null,
      registration: reg,
      payment: paymentEnabled ? {
        amountInr: Number(amount),
        payeeName,
        payeeUpiId,
        seatHoldHours: Number(seatHoldHours),
      } : null,
      deletedAt: existing?.deletedAt ?? null,
      updatedAt: existing?.updatedAt ?? new Date().toISOString(),
      updatedBy: existing?.updatedBy ?? { id: viewer.id ?? "", name: viewer.name, role: "admin" },
    };
    const result = existing
      ? updateEvent(context(viewer), { eventId: existing.id, changes: draft })
      : createEvent(context(viewer), draft);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onClose();
  }

  return (
    <Modal title={existing ? `Edit ${existing.title.en}` : "Create event"} onClose={onClose}>
      <form className="space-y-5" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Festival">
            <select className={inputClass} value={festivalId} onChange={(event) => setFestivalId(event.target.value)} required>
              <option value="">Select festival</option>
              {festivals.filter((item) => item.deletedAt === null).map((festival) => <option key={festival.id} value={festival.id}>{festival.name.en}</option>)}
            </select>
          </Field>
          <Field label="Category">
            <select className={inputClass} value={category} onChange={(event) => setCategory(event.target.value as EventCategory)}>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Title (English, required)"><input className={inputClass} required value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
          <Field label="Title (Telugu, optional)"><input className={inputClass} value={titleTe} onChange={(event) => setTitleTe(event.target.value)} /></Field>
          <Field label="Description (English, required)"><textarea className={`${inputClass} min-h-20 py-2`} required value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
          <Field label="Description (Telugu, optional)"><textarea className={`${inputClass} min-h-20 py-2`} value={descriptionTe} onChange={(event) => setDescriptionTe(event.target.value)} /></Field>
          <Field label="Venue (English, required)"><input className={inputClass} required value={venue} onChange={(event) => setVenue(event.target.value)} /></Field>
          <Field label="Venue (Telugu, optional)"><input className={inputClass} value={venueTe} onChange={(event) => setVenueTe(event.target.value)} /></Field>
          <Field label="Rules (English, optional)"><textarea className={`${inputClass} min-h-20 py-2`} value={rules} onChange={(event) => setRules(event.target.value)} /></Field>
          <Field label="Rules (Telugu, optional)"><textarea className={`${inputClass} min-h-20 py-2`} value={rulesTe} onChange={(event) => setRulesTe(event.target.value)} /></Field>
          <Field label="Eligibility (English, optional)"><textarea className={`${inputClass} min-h-20 py-2`} value={eligibility} onChange={(event) => setEligibility(event.target.value)} /></Field>
          <Field label="Eligibility (Telugu, optional)"><textarea className={`${inputClass} min-h-20 py-2`} value={eligibilityTe} onChange={(event) => setEligibilityTe(event.target.value)} /></Field>
          <Field label="Starts at"><input className={inputClass} type="datetime-local" required value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></Field>
          <Field label="Ends at"><input className={inputClass} type="datetime-local" required value={endsAt} onChange={(event) => setEndsAt(event.target.value)} /></Field>
          <Field label="Override start (optional)"><input className={inputClass} type="datetime-local" value={overrideStartsAt} onChange={(event) => setOverrideStartsAt(event.target.value)} /></Field>
          <Field label="Override end (optional)"><input className={inputClass} type="datetime-local" value={overrideEndsAt} onChange={(event) => setOverrideEndsAt(event.target.value)} /></Field>
          <Field label="Manual status">
            <select className={inputClass} value={manualStatus} onChange={(event) => setManualStatusValue(event.target.value as ManualStatus | "")}>
              <option value="">None</option><option value="delayed">Delayed</option><option value="rescheduled">Rescheduled</option><option value="cancelled">Cancelled</option>
            </select>
          </Field>
          <Field label="Status note (English, optional)"><input className={inputClass} value={statusNote} onChange={(event) => setStatusNote(event.target.value)} /></Field>
          <Field label="Status note (Telugu, optional)"><input className={inputClass} value={statusNoteTe} onChange={(event) => setStatusNoteTe(event.target.value)} /></Field>
        </div>
        <fieldset className="border border-[var(--bd)] p-4">
          <legend className="px-2 text-sm font-semibold">Registration</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Mode">
              <select className={inputClass} value={registrationMode} onChange={(event) => {
                const nextMode = event.target.value as RegistrationConfig["mode"];
                setRegistrationMode(nextMode);
                if (nextMode === "external") setPaymentEnabled(false);
              }}>
                <option value="none">None</option><option value="external">External · Not tracked here</option>
                <option value="individual">Individual</option><option value="core_teams">Core teams</option><option value="self_teams">Self teams</option>
              </select>
            </Field>
            {registrationMode === "external" ? (
              <Field label="External HTTPS registration URL"><input className={inputClass} type="url" required value={externalUrl} onChange={(event) => setExternalUrl(event.target.value)} /></Field>
            ) : registrationMode !== "none" ? (
              <>
                <Field label="Opens at"><input className={inputClass} type="datetime-local" required value={registrationOpen} onChange={(event) => setRegistrationOpen(event.target.value)} /></Field>
                <Field label="Closes at"><input className={inputClass} type="datetime-local" required value={registrationClose} onChange={(event) => setRegistrationClose(event.target.value)} /></Field>
                <Field label="Window override"><select className={inputClass} value={registrationOverride} onChange={(event) => setRegistrationOverride(event.target.value as TimeWindow["override"])}><option value="auto">Auto</option><option value="open">Open</option><option value="closed">Closed</option></select></Field>
                <Field label="Capacity (blank = unlimited)"><input className={inputClass} type="number" min="1" step="1" value={capacity} onChange={(event) => setCapacity(event.target.value)} /></Field>
                {registrationMode === "self_teams" && <>
                  <Field label="Minimum team size"><input className={inputClass} type="number" min="2" value={minTeamSize} onChange={(event) => setMinTeamSize(event.target.value)} /></Field>
                  <Field label="Maximum team size"><input className={inputClass} type="number" min="2" value={maxTeamSize} onChange={(event) => setMaxTeamSize(event.target.value)} /></Field>
                </>}
              </>
            ) : <p className="text-sm text-[var(--mu)]">Registration is not tracked for this event.</p>}
          </div>
        </fieldset>
        <fieldset className="border border-[var(--bd)] p-4">
          <legend className="px-2 text-sm font-semibold">Payment</legend>
          {registrationMode === "external" || registrationMode === "none" ? (
            <p className="text-sm text-[var(--mu)]">Payment configuration is unavailable for this mode.</p>
          ) : <>
            <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={paymentEnabled} onChange={(event) => setPaymentEnabled(event.target.checked)} /> Configure payment (fictional demo details only)
            </label>
            {paymentEnabled && <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Amount (INR)"><input className={inputClass} type="number" min="1" step="1" required value={amount} onChange={(event) => setAmount(event.target.value)} /></Field>
              <Field label="Fictional payee name"><input className={inputClass} required value={payeeName} onChange={(event) => setPayeeName(event.target.value)} /></Field>
              <Field label="Fictional UPI ID"><input className={inputClass} required value={payeeUpiId} onChange={(event) => setPayeeUpiId(event.target.value)} /></Field>
              <Field label="Seat hold (hours)"><input className={inputClass} type="number" min="0" step="1" required value={seatHoldHours} onChange={(event) => setSeatHoldHours(event.target.value)} /></Field>
            </div>}
          </>}
        </fieldset>
        {error && <ActionNotice error>{error}</ActionNotice>}
        <div className="flex justify-end gap-2"><button type="button" className={buttonClass} onClick={onClose}>Cancel</button><button type="submit" className={`${buttonClass} border-[var(--ac)] bg-[var(--ac)] text-white`}>Save event</button></div>
      </form>
    </Modal>
  );
}

function FestivalEditor({
  existing,
  state,
  viewer,
  onClose,
}: {
  existing: Festival | null;
  state: ReturnType<typeof useDemoState>;
  viewer: Viewer;
  onClose: () => void;
}) {
  const [name, setName] = useState(existing?.name.en ?? "");
  const [nameTe, setNameTe] = useState(existing?.name.te ?? "");
  const [tagline, setTagline] = useState(existing?.tagline?.en ?? "");
  const [taglineTe, setTaglineTe] = useState(existing?.tagline?.te ?? "");
  const [description, setDescription] = useState(existing?.description.en ?? "");
  const [descriptionTe, setDescriptionTe] = useState(existing?.description.te ?? "");
  const [termId, setTermId] = useState(existing?.termId ?? state.terms[0]?.id ?? "");
  const [startsAt, setStartsAt] = useState(localDateTime(existing?.startsAt));
  const [endsAt, setEndsAt] = useState(localDateTime(existing?.endsAt));
  const [galleryUrl, setGalleryUrl] = useState(existing?.galleryUrl ?? "");
  const [opensAt, setOpensAt] = useState(localDateTime(existing?.volunteerWindow.opensAt));
  const [closesAt, setClosesAt] = useState(localDateTime(existing?.volunteerWindow.closesAt));
  const [override, setOverride] = useState<TimeWindow["override"]>(existing?.volunteerWindow.override ?? "auto");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const draft: Festival = {
      id: existing?.id ?? `${slugify(name)}-${crypto.randomUUID().slice(0, 8)}`,
      slug: existing?.slug ?? slugify(name),
      termId,
      name: localized(name, nameTe),
      tagline: tagline.trim() ? localized(tagline, taglineTe) : null,
      description: localized(description, descriptionTe),
      startsAt: utcDateTime(startsAt),
      endsAt: utcDateTime(endsAt),
      galleryUrl: galleryUrl.trim() || null,
      volunteerWindow: { opensAt: utcDateTime(opensAt), closesAt: utcDateTime(closesAt), override },
      deletedAt: existing?.deletedAt ?? null,
      updatedAt: existing?.updatedAt ?? new Date().toISOString(),
      updatedBy: existing?.updatedBy ?? { id: viewer.id ?? "", name: viewer.name, role: "admin" },
    };
    const result = existing
      ? updateFestival(context(viewer), { festivalId: existing.id, changes: draft })
      : createFestival(context(viewer), draft);
    if (!result.ok) setError(result.message);
    else onClose();
  }

  return (
    <Modal title={existing ? `Edit ${existing.name.en}` : "Create festival"} onClose={onClose}>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <Field label="Name (English, required)"><input className={inputClass} required value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Name (Telugu, optional)"><input className={inputClass} value={nameTe} onChange={(event) => setNameTe(event.target.value)} /></Field>
        <Field label="Tagline (English)"><input className={inputClass} value={tagline} onChange={(event) => setTagline(event.target.value)} /></Field>
        <Field label="Tagline (Telugu, optional)"><input className={inputClass} value={taglineTe} onChange={(event) => setTaglineTe(event.target.value)} /></Field>
        <Field label="Term"><select className={inputClass} value={termId} onChange={(event) => setTermId(event.target.value)}>{state.terms.map((term) => <option key={term.id} value={term.id}>{term.label}</option>)}</select></Field>
        <Field label="Description (English, required)"><textarea className={`${inputClass} min-h-20 py-2`} required value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
        <Field label="Description (Telugu, optional)"><textarea className={`${inputClass} min-h-20 py-2`} value={descriptionTe} onChange={(event) => setDescriptionTe(event.target.value)} /></Field>
        <Field label="Starts at"><input className={inputClass} type="datetime-local" required value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></Field>
        <Field label="Ends at"><input className={inputClass} type="datetime-local" required value={endsAt} onChange={(event) => setEndsAt(event.target.value)} /></Field>
        <Field label="Gallery URL (HTTPS)"><input className={inputClass} type="url" value={galleryUrl} onChange={(event) => setGalleryUrl(event.target.value)} /></Field>
        <Field label="Volunteer override"><select className={inputClass} value={override} onChange={(event) => setOverride(event.target.value as TimeWindow["override"])}><option value="auto">Auto</option><option value="open">Open</option><option value="closed">Closed</option></select></Field>
        <Field label="Volunteer signups open"><input className={inputClass} type="datetime-local" required value={opensAt} onChange={(event) => setOpensAt(event.target.value)} /></Field>
        <Field label="Volunteer signups close"><input className={inputClass} type="datetime-local" required value={closesAt} onChange={(event) => setClosesAt(event.target.value)} /></Field>
        {error && <div className="sm:col-span-2"><ActionNotice error>{error}</ActionNotice></div>}
        <div className="flex justify-end gap-2 sm:col-span-2"><button className={buttonClass} type="button" onClick={onClose}>Cancel</button><button className={`${buttonClass} border-[var(--ac)] bg-[var(--ac)] text-white`} type="submit">Save festival</button></div>
      </form>
    </Modal>
  );
}

function EventsTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const state = useDemoState();
  const [query, setQuery] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);
  const [kind, setKind] = useState<"events" | "festivals">("events");
  const [editorEvent, setEditorEvent] = useState<FestivalEvent | null | undefined>();
  const [editorFestival, setEditorFestival] = useState<Festival | null | undefined>();
  const [error, setError] = useState("");
  const filteredEvents = state.events.filter((event) =>
    (showDeleted || event.deletedAt === null)
    && `${event.title.en} ${event.category}`.toLowerCase().includes(query.toLowerCase()),
  );
  const filteredFestivals = state.festivals.filter((festival) =>
    (showDeleted || festival.deletedAt === null)
    && `${festival.name.en} ${festival.slug}`.toLowerCase().includes(query.toLowerCase()),
  );
  function showResult<T>(result: { ok: true; data: T } | { ok: false; message: string }) {
    setError(errorText(result));
  }
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Manage content type">
          <button className={`${buttonClass} ${kind === "events" ? "border-[var(--ac)]" : ""}`} onClick={() => setKind("events")} type="button">Events</button>
          <button className={`${buttonClass} ${kind === "festivals" ? "border-[var(--ac)]" : ""}`} onClick={() => setKind("festivals")} type="button">Festivals</button>
        </div>
        {editable && <button className={`${buttonClass} border-[var(--ac)]`} type="button" onClick={() => kind === "events" ? setEditorEvent(null) : setEditorFestival(null)}>Create {kind === "events" ? "event" : "festival"}</button>}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
        <Field label="Search"><input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, category or slug" /></Field>
        <label className="flex min-h-11 items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={showDeleted} onChange={(event) => setShowDeleted(event.target.checked)} /> Include deleted</label>
      </div>
      {error && <ActionNotice error>{error}</ActionNotice>}
      {kind === "events" ? (
        <DataTable label="Events table"><table className="w-full min-w-[900px] border-collapse text-sm">
          <thead><tr><TableHead>Event</TableHead><TableHead>Festival</TableHead><TableHead>Schedule</TableHead><TableHead>Registration</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead></tr></thead>
          <tbody>{filteredEvents.map((event) => <tr key={event.id} className={`border-b border-[var(--bd)] ${event.deletedAt ? "opacity-55" : ""}`}>
            <td className="px-3 py-3"><strong>{event.title.en}</strong><div className="text-xs text-[var(--mu)]">{event.id}</div></td>
            <td className="px-3 py-3">{state.festivals.find((item) => item.id === event.festivalId)?.name.en ?? "—"}</td>
            <td className="px-3 py-3">{formatIST(event.startsAt)}</td>
            <td className="px-3 py-3">{event.registration.mode === "external" ? "Not tracked here" : event.registration.mode}</td>
            <td className="px-3 py-3">{event.manualStatus ?? "None"}{event.deletedAt ? " · Deleted" : ""}</td>
            <td className="px-3 py-3"><div className="flex gap-2">
              {editable && <button className={buttonClass} type="button" onClick={() => setEditorEvent(event)}>Edit</button>}
              {editable && !event.deletedAt && <select aria-label={`Set status for ${event.title.en}`} className="min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-2 text-sm" value={event.manualStatus ?? ""} onChange={(change) => {
                const result = setManualStatus(context(viewer), {
                  eventId: event.id,
                  status: change.target.value ? change.target.value as ManualStatus : null,
                  statusNote: event.statusNote,
                  overrideStartsAt: event.overrideStartsAt,
                  overrideEndsAt: event.overrideEndsAt,
                });
                showResult(result);
              }}><option value="">None</option><option value="delayed">Delayed</option><option value="rescheduled">Rescheduled</option><option value="cancelled">Cancelled</option></select>}
              {editable && (event.deletedAt
                ? <button className={buttonClass} type="button" onClick={() => showResult(restoreEvent(context(viewer), { eventId: event.id }))}>Restore</button>
                : <button className={buttonClass} type="button" onClick={() => showResult(softDeleteEvent(context(viewer), { eventId: event.id }))}>Delete</button>)}
            </div></td>
          </tr>)}</tbody>
        </table></DataTable>
      ) : (
        <DataTable label="Festivals table"><table className="w-full min-w-[850px] border-collapse text-sm">
          <thead><tr><TableHead>Festival</TableHead><TableHead>Term</TableHead><TableHead>Dates</TableHead><TableHead>Volunteer window</TableHead><TableHead>Actions</TableHead></tr></thead>
          <tbody>{filteredFestivals.map((festival) => <tr key={festival.id} className={`border-b border-[var(--bd)] ${festival.deletedAt ? "opacity-55" : ""}`}>
            <td className="px-3 py-3"><strong>{festival.name.en}</strong><div className="text-xs text-[var(--mu)]">{festival.slug}{festival.deletedAt ? " · Deleted" : ""}</div></td>
            <td className="px-3 py-3">{state.terms.find((item) => item.id === festival.termId)?.label ?? festival.termId}</td>
            <td className="px-3 py-3">{formatIST(festival.startsAt)}</td>
            <td className="px-3 py-3">{festival.volunteerWindow.override}</td>
            <td className="px-3 py-3"><div className="flex gap-2">
              {editable && <button className={buttonClass} type="button" onClick={() => setEditorFestival(festival)}>Edit</button>}
              {editable && (festival.deletedAt
                ? <button className={buttonClass} type="button" onClick={() => showResult(restoreFestival(context(viewer), { festivalId: festival.id }))}>Restore</button>
                : <button className={buttonClass} type="button" onClick={() => showResult(softDeleteFestival(context(viewer), { festivalId: festival.id }))}>Delete</button>)}
            </div></td>
          </tr>)}</tbody>
        </table></DataTable>
      )}
      {!editable && <p className="mt-3 text-sm text-[var(--mu)]">Advisor view · read only.</p>}
      {editorEvent !== undefined && <EventEditor existing={editorEvent} festivals={state.festivals} viewer={viewer} onClose={() => setEditorEvent(undefined)} />}
      {editorFestival !== undefined && <FestivalEditor existing={editorFestival} state={state} viewer={viewer} onClose={() => setEditorFestival(undefined)} />}
    </section>
  );
}

function RegistrationsTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const state = useDemoState();
  const [eventId, setEventId] = useState(state.events.find((event) => event.deletedAt === null)?.id ?? "");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const event = state.events.find((item) => item.id === eventId);
  const registrations = state.registrations.filter((item) => item.eventId === eventId);
  const visible = registrations.filter((item) => `${item.userName} ${item.userEmail}`.toLowerCase().includes(query.toLowerCase()));
  const capacity = event?.registration && "maxCapacity" in event.registration ? event.registration.maxCapacity : null;
  const now = new Date().toISOString();
  const yearsSummary = years.map((year) => ({ year, count: registrations.filter((item) => item.year === year && item.status === "active").length }));

  function exportRows() {
    if (!event) return;
    const rows: unknown[][] = [
      ["Name", "Email", "Year", "Status", "Payment", "Checked in"],
      ...visible.map((row) => [row.userName, row.userEmail, row.year, row.status, row.payment?.status ?? "not_required", row.checkedInAt ? "Yes" : "No"]),
    ];
    const result = recordExport(context(viewer), { label: event.title.en, entityId: event.id, rowCount: visible.length });
    if (!result.ok) { setMessage(result.message); return; }
    downloadCsv(`${event.id}-${istDateKey(now)}.csv`, rows);
    setMessage(`Exported ${visible.length} registrations.`);
  }

  function changeFlag(registrationId: string, operation: "verify" | "reject" | "check_in" | "undo_check_in") {
    const result = adminSetRegistrationFlags(context(viewer), { registrationId, operation });
    setMessage(result.ok ? "Registration updated." : result.message);
  }
  return (
    <section>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Event"><select className={inputClass} value={eventId} onChange={(event) => setEventId(event.target.value)}>{state.events.filter((item) => item.deletedAt === null).map((item) => <option key={item.id} value={item.id}>{item.title.en}</option>)}</select></Field>
        <Field label="Search name or email"><input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} /></Field>
        <div className="flex items-end"><button className={buttonClass} type="button" disabled={!editable || !event} onClick={exportRows}>Export CSV</button></div>
      </div>
      {event && <div className="mt-4 grid gap-2 border border-[var(--bd)] bg-[var(--sf)] p-3 sm:grid-cols-2 lg:grid-cols-6">
        {yearsSummary.map((item) => <p key={item.year} className="text-sm"><strong>{item.year}</strong> · {item.count}</p>)}
        <p className="text-sm"><strong>Seats</strong> · {event.registration.mode === "external" ? "Not tracked here" : event.registration.mode === "none" ? "Not applicable" : `${seatsTaken(event, registrations, now)} / ${capacity === null ? "∞" : capacity}`}</p>
      </div>}
      <DataTable label="Registrations table"><table className="w-full min-w-[1000px] border-collapse text-sm">
        <thead><tr><TableHead>Participant</TableHead><TableHead>Year</TableHead><TableHead>Status</TableHead><TableHead>Payment</TableHead><TableHead>Check-in</TableHead><TableHead>Admin actions</TableHead></tr></thead>
        <tbody>{visible.map((registration) => <RegistrationRow key={registration.id} registration={registration} editable={editable} viewer={viewer} onAction={changeFlag} setMessage={setMessage} />)}</tbody>
      </table></DataTable>
      <h3 className="mt-6 font-semibold">Refund pending</h3>
      <ul className="mt-2 space-y-2">{registrations.filter((item) => item.payment?.status === "refund_pending").map((item) => <li key={item.id} className="border border-[var(--bd)] p-3 text-sm">{item.userName} · ₹{item.payment?.amountInr} · withdrawn {item.withdrawnAt ? formatIST(item.withdrawnAt) : ""}</li>)}</ul>
      {message && <ActionNotice error={message.includes("cannot") || message.includes("must")}>{message}</ActionNotice>}
      {!editable && <p className="mt-3 text-sm text-[var(--mu)]">Advisor view · read only.</p>}
    </section>
  );
}

function RegistrationRow({
  registration,
  editable,
  viewer,
  onAction,
  setMessage,
}: {
  registration: Registration;
  editable: boolean;
  viewer: Viewer;
  onAction: (id: string, op: "verify" | "reject" | "check_in" | "undo_check_in") => void;
  setMessage: (message: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(registration.userName);
  const [email, setEmail] = useState(registration.userEmail);
  const [year, setYear] = useState<AcademicYear>(registration.year);
  const [error, setError] = useState("");
  const muted = registration.status === "withdrawn";
  function save() {
    const result = adminUpdateRegistration(context(viewer), {
      registrationId: registration.id,
      userName: name,
      userEmail: email,
      year,
    });
    if (!result.ok) { setError(result.message); return; }
    setError("");
    setEditing(false);
    setMessage("Registration details updated.");
  }
  return <tr className={`border-b border-[var(--bd)] ${muted ? "opacity-50" : ""}`}>
    <td className="px-3 py-3">{editing ? <div className="min-w-60 space-y-1">
      <input className="min-h-11 w-full border border-[var(--bd)] bg-[var(--bg)] px-2" aria-label="Participant name" value={name} onChange={(event) => setName(event.target.value)} />
      <input className="min-h-11 w-full border border-[var(--bd)] bg-[var(--bg)] px-2" aria-label="Participant demo email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      {error && <span className="block text-xs text-[var(--ac)]" role="alert">{error}</span>}
    </div> : <><strong>{registration.userName}</strong><div className="text-xs text-[var(--mu)]">{registration.userEmail}</div></>}</td>
    <td className="px-3 py-3">{editing ? <select aria-label="Academic year" className="min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-2" value={year} onChange={(event) => setYear(event.target.value as AcademicYear)}>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select> : registration.year}</td>
    <td className="px-3 py-3">{registration.status}</td>
    <td className="px-3 py-3">{registration.payment?.status ?? "Not required"}{registration.payment?.utr && <div className="font-mono text-xs text-[var(--mu)]">UTR {registration.payment.utr}</div>}</td>
    <td className="px-3 py-3">{registration.checkedInAt ? `Checked in · ${formatIST(registration.checkedInAt)}` : "Not checked in"}</td>
    <td className="px-3 py-3"><div className="flex flex-wrap gap-2">
      {editable && registration.payment?.status === "pending_verification" && <>
        <button className={buttonClass} type="button" onClick={() => onAction(registration.id, "verify")}>UPI Verified</button>
        <button className={buttonClass} type="button" onClick={() => onAction(registration.id, "reject")}>Reject</button>
      </>}
      {editable && registration.status === "active" && <button className={buttonClass} type="button" onClick={() => onAction(registration.id, registration.checkedInAt ? "undo_check_in" : "check_in")}>{registration.checkedInAt ? "Undo Check-In" : "Door Check-In"}</button>}
      {editable && registration.status === "active" && <button className={buttonClass} type="button" onClick={() => {
        const result = adminWithdrawRegistration(context(viewer), { registrationId: registration.id });
        setMessage(result.ok ? "Registration withdrawn by admin." : result.message);
      }}>Withdraw</button>}
      {editable && (editing
        ? <><button className={buttonClass} type="button" onClick={save}>Save edit</button><button className={buttonClass} type="button" onClick={() => setEditing(false)}>Cancel edit</button></>
        : <button className={buttonClass} type="button" onClick={() => setEditing(true)}>Edit</button>)}
    </div></td>
  </tr>;
}

function TeamsTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const state = useDemoState();
  const eligible = state.events.filter((event) => event.deletedAt === null && ["core_teams", "self_teams"].includes(event.registration.mode));
  const [eventId, setEventId] = useState(eligible[0]?.id ?? "");
  const [teamCount, setTeamCount] = useState("2");
  const [seed, setSeed] = useState("");
  const [placementDrafts, setPlacementDrafts] = useState<Record<string, Placement[]>>({});
  const [summaryDrafts, setSummaryDrafts] = useState<Record<string, LocalizedText>>({});
  const [resultMessage, setResultMessage] = useState("");
  const event = eligible.find((item) => item.id === eventId);
  const teamSet = state.teamSets.find((item) => item.eventId === eventId);
  const result = state.results.find((item) => item.eventId === eventId);
  const currentPlacements = placementDrafts[eventId] ?? result?.placements ?? [];
  const currentSummary = summaryDrafts[eventId] ?? result?.summary ?? { en: "" };
  const core = event?.registration.mode === "core_teams";

  function generate() {
    if (!event) return;
    if (teamSet?.published && !window.confirm("Teams are published. Regenerate and replace the published set?")) return;
    const numberSeed = seed.trim() ? Number(seed) : crypto.getRandomValues(new Uint32Array(1))[0];
    if (!Number.isSafeInteger(numberSeed)) { setResultMessage("Seed must be a whole number."); return; }
    const outcome = generateTeams(context(viewer), {
      eventId,
      teamCount: Number(teamCount),
      seed: numberSeed,
      confirmRegenerate: Boolean(teamSet?.published),
    });
    setResultMessage(outcome.ok ? `Draft generated with seed ${numberSeed}.` : outcome.message);
  }

  function savePlacements() {
    const saved = saveResult(context(viewer), {
      eventId,
      placements: currentPlacements,
      summary: currentSummary.en.trim() ? {
        en: currentSummary.en.trim(),
        ...(currentSummary.te?.trim() ? { te: currentSummary.te.trim() } : {}),
      } : null,
    });
    if (!saved.ok) { setResultMessage(saved.message); return; }
    setPlacementDrafts((drafts) => { const next = { ...drafts }; delete next[eventId]; return next; });
    setSummaryDrafts((drafts) => { const next = { ...drafts }; delete next[eventId]; return next; });
    setResultMessage("Result saved.");
  }

  return (
    <section>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Event"><select className={inputClass} value={eventId} onChange={(event) => { setEventId(event.target.value); }}>{
          eligible.map((item) => <option key={item.id} value={item.id}>{item.title.en}</option>)
        }</select></Field>
        {event && <p className="self-end pb-3 text-sm text-[var(--mu)]">{event.registration.mode === "self_teams" ? "Self-formed teams" : "Core-team draft"}</p>}
      </div>
      {core && <>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Field label="Team count"><input className={inputClass} disabled={!editable} type="number" min="1" max="32" value={teamCount} onChange={(event) => setTeamCount(event.target.value)} /></Field>
          <Field label="Optional deterministic seed"><input className={inputClass} disabled={!editable} type="number" step="1" value={seed} onChange={(event) => setSeed(event.target.value)} placeholder="Blank = random seed" /></Field>
          {editable && <div className="flex items-end"><button className={buttonClass} type="button" onClick={generate}>Generate snake draft</button></div>}
        </div>
        {teamSet && <DraftPreview teamSet={teamSet} eventId={eventId} viewer={viewer} editable={editable} />}
        {teamSet && editable && <div className="mt-3 flex items-center gap-3">
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={teamSet.published} onChange={(event) => {
            const outcome = publishTeams(context(viewer), { eventId, published: event.target.checked });
            setResultMessage(outcome.ok ? (event.target.checked ? "Teams published." : "Teams unpublished.") : outcome.message);
          }} /> Publish teams</label>
          {teamSet.seed !== null && <span className="text-sm text-[var(--mu)]">Seed: {teamSet.seed}</span>}
        </div>}
      </>}
      {!core && teamSet && <SelfTeams teamSet={teamSet} eventId={eventId} viewer={viewer} editable={editable} />}
      {!teamSet && !core && <p className="mt-4 text-sm text-[var(--mu)]">No self-formed teams have registered for this event yet.</p>}
      <div className="mt-8 border-t border-[var(--bd)] pt-5">
        <h3 className="serif text-xl font-semibold">Results &amp; Winners</h3>
        <p className="mt-1 text-sm text-[var(--mu)]">Ranked placements can be published on the event detail page.</p>
        <div className="mt-3 space-y-2">
          {currentPlacements.map((placement, index) => <div key={`${placement.rank}-${index}`} className="grid gap-2 sm:grid-cols-[6rem_1fr_12rem_auto]">
            <label className="sr-only" htmlFor={`rank-${index}`}>Rank {index + 1}</label><input disabled={!editable} id={`rank-${index}`} className={inputClass} aria-label={`Rank ${index + 1}`} type="number" min="1" value={placement.rank} onChange={(event) => setPlacementDrafts((all) => ({ ...all, [eventId]: currentPlacements.map((item, rowIndex) => rowIndex === index ? { ...item, rank: Number(event.target.value) } : item) }))} />
            <input disabled={!editable} className={inputClass} aria-label={`Placement ${index + 1}`} placeholder="Team or participant" value={placement.label} onChange={(event) => setPlacementDrafts((all) => ({ ...all, [eventId]: currentPlacements.map((item, rowIndex) => rowIndex === index ? { ...item, label: event.target.value } : item) }))} />
            <input disabled={!editable} className={inputClass} aria-label={`Score ${index + 1}`} placeholder="Optional score" value={placement.score ?? ""} onChange={(event) => setPlacementDrafts((all) => ({ ...all, [eventId]: currentPlacements.map((item, rowIndex) => rowIndex === index ? { ...item, score: event.target.value || null } : item) }))} />
            {editable && <button className={buttonClass} type="button" onClick={() => setPlacementDrafts((all) => ({ ...all, [eventId]: currentPlacements.filter((_, rowIndex) => rowIndex !== index).map((item, rank) => ({ ...item, rank: rank + 1 })) }))}>Remove</button>}
          </div>)}
        </div>
        {editable && <div className="mt-3 flex flex-wrap gap-2">
          <button className={buttonClass} type="button" onClick={() => setPlacementDrafts((all) => ({ ...all, [eventId]: [...currentPlacements, { rank: currentPlacements.length + 1, label: "", score: null }] }))}>Add placement</button>
          <button className={buttonClass} type="button" onClick={savePlacements}>Save results</button>
          {result && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={result.published} onChange={(event) => {
            const outcome = publishResult(context(viewer), { eventId, published: event.target.checked });
            setResultMessage(outcome.ok ? "Result publication updated." : outcome.message);
          }} /> Publish results</label>}
        </div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Result summary (English)"><textarea disabled={!editable} className={`${inputClass} min-h-20 py-2`} value={currentSummary.en} onChange={(event) => setSummaryDrafts((all) => ({ ...all, [eventId]: { ...currentSummary, en: event.target.value } }))} /></Field>
          <Field label="Result summary (Telugu, optional)"><textarea disabled={!editable} className={`${inputClass} min-h-20 py-2`} value={currentSummary.te ?? ""} onChange={(event) => setSummaryDrafts((all) => ({ ...all, [eventId]: { ...currentSummary, te: event.target.value } }))} /></Field>
        </div>
      </div>
      {resultMessage && <ActionNotice error={resultMessage.includes("must") || resultMessage.includes("cannot")}>{resultMessage}</ActionNotice>}
      {!editable && <p className="mt-3 text-sm text-[var(--mu)]">Advisor view · read only.</p>}
    </section>
  );
}

function DraftPreview({ teamSet, eventId, viewer, editable }: { teamSet: TeamSet; eventId: string; viewer: Viewer; editable: boolean }) {
  const state = useDemoState();
  const [message, setMessage] = useState("");
  const report = balanceReport(teamSet.teams);
  return <>
    <div className="mt-5 grid gap-3 md:grid-cols-2">
      {teamSet.teams.map((team) => <article key={team.id} className="border border-[var(--bd)] bg-[var(--sf)] p-4">
        <h3 className="font-semibold">{team.name} <span className="text-xs text-[var(--mu)]">({team.members.length})</span></h3>
        <ul className="mt-2 divide-y divide-[var(--bd)]">{team.members.map((member) => <li key={member.userId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
          <span>{member.name} · {member.year} · Skill {member.skill ?? "—"}</span>
          {editable && <label className="text-xs">Move to
            <select className="ml-1 min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-2" value={team.id} onChange={(event) => {
              const response = moveTeamMember(context(viewer), { eventId, userId: member.userId, toTeamId: event.target.value });
              setMessage(response.ok ? "Player moved." : response.message);
            }}>
              {teamSet.teams.map((target) => <option key={target.id} value={target.id}>{target.name}</option>)}
            </select>
          </label>}
        </li>)}</ul>
      </article>)}
    </div>
    <DataTable label="Draft balance report"><table className="w-full min-w-[620px] border-collapse text-sm"><thead><tr><TableHead>Team</TableHead>{years.map((year) => <TableHead key={year}>{year}</TableHead>)}<TableHead>Skill sum</TableHead></tr></thead><tbody>
      {report.map((row) => <tr className="border-b border-[var(--bd)]" key={row.teamId}><td className="px-3 py-2">{row.teamName}</td>{years.map((year) => <td className="px-3 py-2" key={year}>{row.yearCounts[year]}</td>)}<td className="px-3 py-2">{row.skillSum}</td></tr>)}
    </tbody></table></DataTable>
    {message && <ActionNotice error={message.includes("cannot") || message.includes("not found")}>{message}</ActionNotice>}
    {!state.registrations.some((registration) => registration.eventId === eventId && registration.status === "active") && <ActionNotice error>No active registrations for this event.</ActionNotice>}
  </>;
}

function SelfTeams({ teamSet, eventId, viewer, editable }: { teamSet: TeamSet; eventId: string; viewer: Viewer; editable: boolean }) {
  const [message, setMessage] = useState("");
  return <div className="mt-4 grid gap-3 md:grid-cols-2">{teamSet.teams.map((team) => <article key={team.id} className="border border-[var(--bd)] p-4">
    <h3 className="font-semibold">{team.name}</h3>
    <label className="mt-2 block text-sm">Captain
      <select disabled={!editable} className={inputClass} value={team.captainUserId ?? ""} onChange={(event) => {
        const outcome = reassignCaptain(context(viewer), { eventId, teamId: team.id, userId: event.target.value });
        setMessage(outcome.ok ? "Captain reassigned." : outcome.message);
      }}>
        <option value="">No captain</option>{team.members.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}
      </select>
    </label>
    <ul className="mt-2 space-y-1 text-sm">{team.members.map((member) => <li key={member.userId} className="flex min-h-11 items-center justify-between gap-2">{member.name} · {member.year}
      {editable && <button className={buttonClass} type="button" onClick={() => {
        const outcome = adminRemoveTeamMember(context(viewer), { eventId, teamId: team.id, userId: member.userId });
        setMessage(outcome.ok ? "Team member removed." : outcome.message);
      }}>Remove</button>}
    </li>)}</ul>
  </article>)}
  {message && <div className="md:col-span-2"><ActionNotice error={message.includes("not found") || message.includes("must")}>{message}</ActionNotice></div>}
  </div>;
}

function VolunteersTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const state = useDemoState();
  const [festivalId, setFestivalId] = useState(state.festivals[0]?.id ?? "");
  const [area, setArea] = useState<VolunteerArea | "">("");
  const [message, setMessage] = useState("");
  const festival = state.festivals.find((item) => item.id === festivalId);
  const volunteers = state.volunteers.filter((item) => item.festivalId === festivalId && (!area || item.area === area));
  function changeOverride(value: TimeWindow["override"]) {
    if (!festival) return;
    const outcome = setWindowOverride(context(viewer), {
      festivalId,
      kind: "volunteer",
      window: { ...festival.volunteerWindow, override: value },
    });
    setMessage(outcome.ok ? `Volunteer window set to ${value}.` : outcome.message);
  }
  function exportVolunteers() {
    if (!festival) return;
    const rows: unknown[][] = [
      ["Name", "Email", "Preferred area", "Signed up", "Withdrawn"],
      ...volunteers.map((item) => [item.userName, item.userEmail, item.area, formatIST(item.createdAt), item.withdrawnAt ? "Yes" : "No"]),
    ];
    const response = recordExport(context(viewer), { label: `${festival.name.en} volunteers`, entityId: festival.id, rowCount: volunteers.length });
    if (!response.ok) { setMessage(response.message); return; }
    downloadCsv(`${festival.slug}-volunteers-${istDateKey(new Date())}.csv`, rows);
    setMessage(`Exported ${volunteers.length} volunteers.`);
  }
  return <section>
    <div className="grid gap-3 sm:grid-cols-3">
      <Field label="Festival"><select className={inputClass} value={festivalId} onChange={(event) => setFestivalId(event.target.value)}>{state.festivals.map((item) => <option key={item.id} value={item.id}>{item.name.en}</option>)}</select></Field>
      <Field label="Preferred area"><select className={inputClass} value={area} onChange={(event) => setArea(event.target.value as VolunteerArea | "")}><option value="">All areas</option>{areas.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></Field>
      {editable ? <Field label="Volunteer window override"><select className={inputClass} value={festival?.volunteerWindow.override ?? "auto"} onChange={(event) => changeOverride(event.target.value as TimeWindow["override"])}><option value="auto">Auto</option><option value="open">Open</option><option value="closed">Closed</option></select></Field> : <p className="self-end pb-3 text-sm">Window: {festival?.volunteerWindow.override}</p>}
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[var(--bd)] bg-[var(--sf)] p-3">
      <p className="text-sm"><strong>Community members</strong> · {state.communityMembers.filter((member) => member.leftAt === null).length}</p>
      {editable && <button className={buttonClass} type="button" onClick={exportVolunteers}>Export CSV</button>}
    </div>
    <DataTable label="Volunteers table"><table className="w-full min-w-[700px] border-collapse text-sm"><thead><tr><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Area</TableHead><TableHead>Signed up</TableHead><TableHead>Status</TableHead></tr></thead><tbody>
      {volunteers.map((item) => <tr className={`border-b border-[var(--bd)] ${item.withdrawnAt ? "opacity-50" : ""}`} key={item.id}><td className="px-3 py-3">{item.userName}</td><td className="px-3 py-3">{item.userEmail}</td><td className="px-3 py-3">{item.area.replaceAll("_", " ")}</td><td className="px-3 py-3">{formatIST(item.createdAt)}</td><td className="px-3 py-3">{item.withdrawnAt ? "Withdrawn" : "Active"}</td></tr>)}
    </tbody></table></DataTable>
    <h3 className="mt-7 font-semibold">Alumni approvals</h3>
    <DataTable label="Pending alumni profiles"><table className="w-full min-w-[700px] border-collapse text-sm"><thead><tr><TableHead>Name</TableHead><TableHead>Batch</TableHead><TableHead>Organization</TableHead><TableHead>Submitted</TableHead><TableHead>Review</TableHead></tr></thead><tbody>
      {state.alumni.filter((profile) => profile.status === "pending").map((profile) => <tr className="border-b border-[var(--bd)]" key={profile.id}><td className="px-3 py-3">{profile.name}</td><td className="px-3 py-3">{profile.batch}</td><td className="px-3 py-3">{profile.org}</td><td className="px-3 py-3">{formatIST(profile.submittedAt)}</td><td className="px-3 py-3"><div className="flex gap-2">{editable && <>
        <button className={buttonClass} type="button" onClick={() => { const outcome = approveAlumni(context(viewer), { profileId: profile.id }); setMessage(outcome.ok ? "Alumni profile approved." : outcome.message); }}>Approve</button>
        <button className={buttonClass} type="button" onClick={() => { const outcome = rejectAlumni(context(viewer), { profileId: profile.id }); setMessage(outcome.ok ? "Alumni profile rejected." : outcome.message); }}>Reject</button>
      </>}</div></td></tr>)}
    </tbody></table></DataTable>
    {message && <ActionNotice>{message}</ActionNotice>}
    {!editable && <p className="mt-3 text-sm text-[var(--mu)]">Advisor view · read only.</p>}
  </section>;
}

function ComplaintsTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  useDemoState();
  const drawerRef = useRef<HTMLElement>(null);
  const drawerTriggerRef = useRef<HTMLButtonElement>(null);
  const [channel, setChannel] = useState<"all" | "confidential" | "anonymous">("all");
  const [status, setStatus] = useState<ComplaintStatus | "">("");
  const [selectedId, setSelectedId] = useState("");
  const [message, setMessage] = useState("");
  const complaintRows = listComplaintsFor(viewer);
  const filtered = complaintRows.filter((item) => (channel === "all" || item.channel === channel) && (!status || item.status === status));
  const selected = complaintRows.find((item) => item.id === selectedId);
  useEffect(() => {
    if (!selected) {
      if (!selectedId) drawerTriggerRef.current?.focus();
      return;
    }
    drawerRef.current?.querySelector<HTMLElement>("button")?.focus();
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setSelectedId("");
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [selectedId, selected]);
  function trapDrawerFocus(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !drawerRef.current) return;
    const focusable = Array.from(drawerRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    ));
    if (!focusable.length) return;
    if (event.shiftKey && document.activeElement === focusable[0]) {
      event.preventDefault();
      focusable[focusable.length - 1].focus();
    } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
      event.preventDefault();
      focusable[0].focus();
    }
  }
  function updateStatus(next: ComplaintStatus) {
    if (!selected) return;
    const outcome = setComplaintStatus(context(viewer), { complaintId: selected.id, status: next });
    setMessage(outcome.ok ? `Complaint marked ${next}.` : outcome.message);
  }
  return <section>
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Channel"><select className={inputClass} value={channel} onChange={(event) => setChannel(event.target.value as typeof channel)}><option value="all">All channels</option><option value="confidential">Confidential</option><option value="anonymous">Anonymous</option></select></Field>
        <Field label="Status"><select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as ComplaintStatus | "")}><option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</select></Field>
      </div>
      <DataTable label="Complaints inbox"><table className="w-full min-w-[580px] border-collapse text-sm"><thead><tr><TableHead>Channel</TableHead><TableHead>Target</TableHead><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead>Read</TableHead></tr></thead><tbody>
        {filtered.map((item) => <tr key={item.id} className={`border-b border-[var(--bd)] ${selectedId === item.id ? "bg-[var(--sf)]" : ""}`}>
          <td className="px-3 py-3"><button className="min-h-11 text-left font-semibold underline underline-offset-2" type="button" aria-haspopup="dialog" aria-label={`Open ${item.channel} complaint details`} onClick={(event) => {
            drawerTriggerRef.current = event.currentTarget;
            setSelectedId(item.id);
          }}>{item.channel}</button></td>
          <td className="px-3 py-3">{item.target}</td>
          <td className="px-3 py-3">{item.channel === "anonymous" ? item.createdDate : formatIST(item.createdAt)}</td>
          <td className="px-3 py-3">{item.status}</td><td className="px-3 py-3">{item.readAt ? "Read" : "Unread"}</td>
        </tr>)}
      </tbody></table></DataTable>
      {message && <ActionNotice error={message.includes("cannot")}>{message}</ActionNotice>}
    </div>
    {selected && <div className="fixed inset-0 z-[75] bg-black/40" onMouseDown={(event) => {
      if (event.target === event.currentTarget) setSelectedId("");
    }}>
      <aside ref={drawerRef} role="dialog" aria-modal="true" aria-label="Complaint details" data-lenis-prevent onKeyDown={trapDrawerFocus} className="absolute inset-y-0 right-0 w-full max-w-xl overflow-y-auto border-l border-[var(--bd)] bg-[var(--bg)] p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wide text-[var(--mu)]">{selected.channel} · {selected.target}</p><h3 className="serif mt-1 text-xl font-semibold">Complaint detail</h3></div><button className={buttonClass} type="button" onClick={() => setSelectedId("")}>Close</button></div>
        {selected.target === "core_member" && <p className="mt-3 border-l-4 border-[var(--ac)] bg-[var(--bg)] p-3 text-sm">Routed directly to the Faculty Advisor (hidden from student core admins)</p>}
        {selected.channel === "confidential" && <p className="mt-3 text-sm">From {selected.submittedBy.name} · {selected.submittedBy.email}</p>}
        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">{selected.body}</p>
        {selected.readAt && <p className="mt-3 text-xs text-[var(--mu)]">Read by {selected.readBy?.name ?? "admin"} · {formatIST(selected.readAt)}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {!selected.readAt && <button className={buttonClass} type="button" onClick={() => {
            const response = markComplaintRead(context(viewer), { complaintId: selected.id });
            setMessage(response.ok ? "Marked read." : response.message);
          }}>Mark read</button>}
          {editable && <select aria-label="Update complaint status" className="min-h-11 border border-[var(--bd)] bg-[var(--bg)] px-2" value={selected.status} onChange={(event) => updateStatus(event.target.value as ComplaintStatus)}>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</select>}
          {editable && selected.route === "core_admins" && <button className={buttonClass} type="button" onClick={() => {
            const response = escalateComplaint(context(viewer), { complaintId: selected.id });
            setMessage(response.ok ? "Escalated to the Faculty Advisor." : response.message);
            if (response.ok) setSelectedId("");
          }}>Escalate to Faculty Advisor</button>}
        </div>
        {!editable && <p className="mt-4 text-xs text-[var(--mu)]">Advisor view · read-only complaints.</p>}
      </aside>
    </div>}
    <p className="mt-3 text-xs text-[var(--mu)]">Complaints are never deletable or exportable. Complaint text and submitter details are never written to the audit log.</p>
  </section>;
}

function CommitteeAuditTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const state = useDemoState();
  const [entity, setEntity] = useState("");
  const [actor, setActor] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const visibleAudit = can(viewer, "view_audit") ? state.audit : [];
  const auditRows = [...visibleAudit].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .filter((item) => (!entity || item.entity === entity) && (!actor || item.actor.name.toLowerCase().includes(actor.toLowerCase())));
  function show<T>(response: { ok: true; data: T } | { ok: false; message: string }, success: string) {
    setMessage(response.ok ? success : response.message);
  }
  return <section>
    <h3 className="serif text-xl font-semibold">Core committee</h3>
    {editable && <form className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(event) => {
      event.preventDefault();
      const response = addCommitteeMember(context(viewer), { name, email });
      show(response, "Admin added.");
      if (response.ok) { setName(""); setEmail(""); }
    }}>
      <Field label="Name"><input className={inputClass} required value={name} onChange={(event) => setName(event.target.value)} /></Field>
      <Field label="Institute email"><input className={inputClass} type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
      <div className="flex items-end"><button className={buttonClass} type="submit">Add admin</button></div>
    </form>}
    <DataTable label="Committee members"><table className="w-full min-w-[700px] border-collapse text-sm"><thead><tr><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>State</TableHead><TableHead>Actions</TableHead></tr></thead><tbody>
      {state.committee.map((member) => <tr key={member.id} className="border-b border-[var(--bd)]">
        <td className="px-3 py-3">{member.name}</td><td className="px-3 py-3">{member.email}</td><td className="px-3 py-3">{member.role}</td><td className="px-3 py-3">{member.active ? "Active" : "Inactive"}</td>
        <td className="px-3 py-3">{editable && member.role === "admin" && <div className="flex gap-2">
          <button className={buttonClass} type="button" onClick={() => show(setCommitteeActive(context(viewer), { memberId: member.id, active: !member.active }), member.active ? "Admin deactivated." : "Admin activated.")}>{member.active ? "Deactivate" : "Activate"}</button>
          <button className={buttonClass} type="button" onClick={() => show(removeCommitteeMember(context(viewer), { memberId: member.id }), "Admin removed.")}>Remove</button>
        </div>}</td>
      </tr>)}
    </tbody></table></DataTable>
    {!editable && <p className="mt-2 text-sm text-[var(--mu)]">Advisor entry and committee are read only. The advisor does not count toward the minimum of 2 active admins.</p>}
    {message && <ActionNotice error={message.includes("At least") || message.includes("Use ") || message.includes("already")}>{message}</ActionNotice>}
    <div className="mt-8 border-t border-[var(--bd)] pt-5">
      <h3 className="serif text-xl font-semibold">Audit log</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Filter by entity"><select className={inputClass} value={entity} onChange={(event) => setEntity(event.target.value)}><option value="">All entities</option>{Array.from(new Set(visibleAudit.map((item) => item.entity))).map((item) => <option key={item} value={item}>{item}</option>)}</select></Field>
        <Field label="Filter by actor"><input className={inputClass} value={actor} onChange={(event) => setActor(event.target.value)} placeholder="Name contains…" /></Field>
      </div>
      <DataTable label="Audit log table"><table className="w-full min-w-[1000px] border-collapse text-sm"><thead><tr><TableHead>Changed at (IST)</TableHead><TableHead>Entity</TableHead><TableHead>Field</TableHead><TableHead>Old → new</TableHead><TableHead>Changed by</TableHead></tr></thead><tbody>
        {auditRows.map((entry) => <tr className="border-b border-[var(--bd)]" key={entry.id}>
          <td className="whitespace-nowrap px-3 py-3">{formatIST(entry.at)}</td><td className="px-3 py-3">{entry.entity}{entry.entityLabel ? ` · ${entry.entityLabel}` : ""}</td><td className="px-3 py-3">{entry.field ?? entry.action}</td><td className="max-w-md break-words px-3 py-3">{entry.oldValue ?? "—"} → {entry.newValue ?? "—"}</td><td className="px-3 py-3">{entry.actor.name} · {entry.actor.role}</td>
        </tr>)}
      </tbody></table></DataTable>
      <p className="mt-2 text-xs text-[var(--mu)]">Append-only. No edit or delete controls are available.</p>
    </div>
  </section>;
}

export default function AdminWorkspace() {
  const viewer = useViewer();
  const state = useDemoState();
  const hydrated = useHydrated();
  const [activeTab, setActiveTab] = useState<TabId>("events");
  const [switchError, setSwitchError] = useState("");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const privileged = viewer.role === "admin" || viewer.role === "advisor";
  const editable = viewer.role === "admin";
  const allowedTabs = useMemo(() => tabs.filter((tab) => {
    if (tab.id === "events") return can(viewer, "view_events");
    if (tab.id === "registrations") return can(viewer, "view_registrations");
    if (tab.id === "teams") return can(viewer, "view_teams");
    if (tab.id === "volunteers") return can(viewer, "view_volunteers") || can(viewer, "view_alumni");
    if (tab.id === "complaints") return viewer.role === "admin" || viewer.role === "advisor";
    return can(viewer, "view_committee") || can(viewer, "view_audit");
  }), [viewer]);

  function switchToAdmin() {
    const admin = state.committee.find((item) => item.role === "admin" && item.active);
    if (!admin) { setSwitchError("No active demo admin is available."); return; }
    const result = switchDemoViewer(context(viewer), {
      id: admin.id, role: "admin", name: admin.name, email: admin.email, year: null,
    });
    setSwitchError(result.ok ? "" : result.message);
  }

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!direction) return;
    event.preventDefault();
    const next = (index + direction + allowedTabs.length) % allowedTabs.length;
    setActiveTab(allowedTabs[next].id);
    tabRefs.current[next]?.focus();
  }

  if (!hydrated) return <section className="bgp min-h-[65vh] px-5 py-16 sm:px-8 lg:px-12"><div className="mx-auto max-w-7xl text-sm text-[var(--mu)]">Loading demo workspace…</div></section>;
  if (!privileged) return (
    <section className="bgp min-h-[65vh] px-5 py-16 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-3xl border border-[var(--bd)] bg-[var(--sf)] p-7 sm:p-10">
        <p className="eb">Restricted workspace</p>
        <h1 className="serif mt-3 text-3xl font-semibold">Admin access required</h1>
        <p className="mt-3 max-w-xl leading-7 text-[var(--mu)]">This workspace is for active community admins and the Faculty Advisor. The prototype uses fictional sample data; no real changes are made.</p>
        {demoMode && <button className={`${buttonClass} mt-5 border-[var(--ac)] bg-[var(--ac)] px-5 text-white`} type="button" onClick={switchToAdmin}>Switch to Demo Admin Preview</button>}
        {!demoMode && <p className="mt-4 text-sm">Sign in with an authorized institute account to continue.</p>}
        {switchError && <ActionNotice error>{switchError}</ActionNotice>}
      </div>
    </section>
  );

  const currentTab = allowedTabs.some((tab) => tab.id === activeTab) ? activeTab : allowedTabs[0]?.id;
  return (
    <section className="bgp min-h-[70vh] px-4 py-8 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-[1500px]">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--bd)] pb-5">
          <div><p className="eb">Prototype · {viewer.role === "admin" ? "Admin workspace" : "Advisor view"}</p><h1 className="serif mt-2 text-3xl font-semibold sm:text-4xl">Community operations</h1></div>
          <div className="text-sm text-[var(--mu)]">{viewer.name} · {viewer.role}</div>
        </header>
        <div role="tablist" aria-label="Admin workspace sections" className="mb-5 flex max-w-full gap-1 overflow-x-auto border-b border-[var(--bd)]" data-lenis-prevent>
          {allowedTabs.map((tab, index) => <button
            key={tab.id}
            ref={(element) => { tabRefs.current[index] = element; }}
            id={`admin-tab-${tab.id}`}
            role="tab"
            aria-selected={currentTab === tab.id}
            aria-controls={`admin-panel-${tab.id}`}
            tabIndex={currentTab === tab.id ? 0 : -1}
            className={`min-h-11 shrink-0 border-b-2 px-3 text-sm font-semibold ${currentTab === tab.id ? "border-[var(--ac)] text-[var(--ac)]" : "border-transparent text-[var(--mu)] hover:text-[var(--tx)]"}`}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(event) => handleTabKey(event, index)}
          >{tab.label}</button>)}
        </div>
        {allowedTabs.map((tab) => <div key={tab.id} id={`admin-panel-${tab.id}`} role="tabpanel" aria-labelledby={`admin-tab-${tab.id}`} hidden={currentTab !== tab.id}>
          {currentTab === tab.id && tab.id === "events" && <EventsTab viewer={viewer} editable={editable} />}
          {currentTab === tab.id && tab.id === "registrations" && <RegistrationsTab viewer={viewer} editable={editable} />}
          {currentTab === tab.id && tab.id === "teams" && <TeamsTab viewer={viewer} editable={editable} />}
          {currentTab === tab.id && tab.id === "volunteers" && <VolunteersTab viewer={viewer} editable={editable} />}
          {currentTab === tab.id && tab.id === "complaints" && <ComplaintsTab viewer={viewer} editable={editable} />}
          {currentTab === tab.id && tab.id === "committee" && <CommitteeAuditTab viewer={viewer} editable={editable} />}
        </div>)}
        <p className="mt-7 border-t border-[var(--bd)] pt-3 text-xs text-[var(--mu)]">Demo workspace state is stored in this browser only. All displayed people and payment details are fictional.</p>
      </div>
    </section>
  );
}
