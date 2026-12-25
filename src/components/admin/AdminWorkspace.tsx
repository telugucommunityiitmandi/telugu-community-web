"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useId,
  cloneElement,
  isValidElement,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { listComplaintsFor } from "@/lib/demo/visibility";
import { isDemoMode } from "@/lib/demo-mode";
import { useViewer } from "@/lib/seams/viewer";
import { can } from "@/lib/demo/permissions";
import { balanceReport } from "@/lib/teams";
import { seatsTaken } from "@/lib/seats";
import { formatIST, getEventDisplayStatus, istDateKey } from "@/lib/time";
import { toCsv } from "@/lib/csv";
import AdminShell, { type AdminTabDefinition } from "@/components/admin/AdminShell";
import { useAdminFeedback } from "@/components/admin/AdminFeedback";
import { PageHeader } from "@/components/ui/PageHeader";
import { Notice } from "@/components/ui/Notice";
import { Field as UIKitField } from "@/components/ui/Field";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Te } from "@/components/ui/Te";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal as UIKitModal } from "@/components/ui/Modal";
import { Drawer } from "@/components/ui/Drawer";
import { DataTable as AdminDataTable } from "@/components/admin/DataTable";
import { previewAsAdmin } from "@/lib/seams/viewer";
import { useAdminData, type AdminData } from "@/components/admin/useAdminData";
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

const years: AcademicYear[] = ["Y1", "Y2", "Y3", "Y4", "PG"];
const categories: EventCategory[] = ["game", "competition", "puja", "food", "cultural", "workshop", "other"];
const areas: VolunteerArea[] = ["decoration", "food", "games", "registration_desk", "any"];
const statuses: ComplaintStatus[] = ["new", "reviewing", "resolved", "dismissed"];
const tabs = [
  { id: "festivals", label: "Festivals & Events" },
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

function ActionNotice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  const { notify } = useAdminFeedback();
  const message = typeof children === "string" ? children : "";
  useEffect(() => {
    if (message) notify({ tone: error ? "error" : "success", message });
  }, [error, message, notify]);
  return null;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  const id = useId();
  const control = isValidElement<{ id?: string }>(children)
    ? cloneElement(children, { id: children.props.id ?? id })
    : children;
  return <UIKitField label={label} htmlFor={id} hint={hint}>{control}</UIKitField>;
}

const inputClass = "mt-1 min-h-11 w-full border border-border-strong bg-bg px-3 text-sm font-normal text-text";
const buttonClass = "inline-flex min-h-11 items-center justify-center border border-border-strong bg-bg px-3 text-sm font-semibold text-text hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50";

function DataTable({ children, label }: { children: ReactNode; label: string }) {
  return <div role="region" tabIndex={0} className="mt-4 max-w-full overflow-x-auto border border-border" aria-label={label}>{children}</div>;
}

function TableHead({ children }: { children: ReactNode }) {
  return <th className="sticky top-0 z-10 whitespace-nowrap border-b border-border bg-surface px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide">{children}</th>;
}

function EventEditor({
  existing,
  festivals,
  viewer,
  initialFestivalId,
  onClose,
}: {
  existing: FestivalEvent | null;
  festivals: Festival[];
  viewer: Viewer;
  initialFestivalId?: string;
  onClose: () => void;
}) {
  const firstFestival = festivals.find((item) => item.deletedAt === null);
  const [festivalId, setFestivalId] = useState(existing?.festivalId ?? initialFestivalId ?? firstFestival?.id ?? "");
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
  const { notify } = useAdminFeedback();

  const { actions } = useAdminData();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    const result = await (existing
      ? actions.updateEvent(context(viewer), { eventId: existing.id, changes: draft })
      : actions.createEvent(context(viewer), draft));
    if (!result.ok) {
      notify({ tone: "error", message: result.message });
      return;
    }
    notify({ tone: "success", message: existing ? "Event updated." : "Event created." });
    onClose();
  }

  const festivalName = festivals.find((festival) => festival.id === festivalId)?.name.en ?? "festival";
  return (
    <div>
      <h2 className="serif mb-5 text-2xl font-semibold" tabIndex={-1}>
        {existing ? "Edit event" : `Add event to ${festivalName}`}
      </h2>
      <form className="space-y-5" onSubmit={submit}>
        <fieldset className="border border-border p-4">
          <legend className="px-2 text-sm font-semibold">Basics</legend>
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
          <Field label="Title (English, required)" hint="Required; shown as the primary event title."><input className={inputClass} required value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
          <Field label="Title (Telugu, optional)" hint="Optional Telugu title."><input className={inputClass} value={titleTe} onChange={(event) => setTitleTe(event.target.value)} /></Field>
          <Field label="Description (English, required)" hint="Required; share the event details in English."><textarea className={`${inputClass} min-h-20 py-2`} required value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
          <Field label="Description (Telugu, optional)" hint="Optional Telugu translation."><textarea className={`${inputClass} min-h-20 py-2`} value={descriptionTe} onChange={(event) => setDescriptionTe(event.target.value)} /></Field>
          <Field label="Venue (English, required)" hint="Required; include a clear campus location."><input className={inputClass} required value={venue} onChange={(event) => setVenue(event.target.value)} /></Field>
          <Field label="Venue (Telugu, optional)" hint="Optional Telugu translation."><input className={inputClass} value={venueTe} onChange={(event) => setVenueTe(event.target.value)} /></Field>
          <Field label="Rules (English, optional)"><textarea className={`${inputClass} min-h-20 py-2`} value={rules} onChange={(event) => setRules(event.target.value)} /></Field>
          <Field label="Rules (Telugu, optional)"><textarea className={`${inputClass} min-h-20 py-2`} value={rulesTe} onChange={(event) => setRulesTe(event.target.value)} /></Field>
          <Field label="Eligibility (English, optional)"><textarea className={`${inputClass} min-h-20 py-2`} value={eligibility} onChange={(event) => setEligibility(event.target.value)} /></Field>
          <Field label="Eligibility (Telugu, optional)"><textarea className={`${inputClass} min-h-20 py-2`} value={eligibilityTe} onChange={(event) => setEligibilityTe(event.target.value)} /></Field>
          </div>
        </fieldset>
        <fieldset className="border border-border p-4">
          <legend className="px-2 text-sm font-semibold">Time and status</legend>
          <div className="grid gap-3 sm:grid-cols-2">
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
        </fieldset>
        <fieldset className="border border-border p-4">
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
            ) : <p className="text-sm text-muted">Registration is not tracked for this event.</p>}
          </div>
        </fieldset>
        {registrationMode !== "external" && registrationMode !== "none" && (
          <fieldset className="border border-border p-4">
          <legend className="px-2 text-sm font-semibold">Payment</legend>
          <>
            <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={paymentEnabled} onChange={(event) => setPaymentEnabled(event.target.checked)} /> Configure payment (fictional demo details only)
            </label>
            {paymentEnabled && <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Amount (INR)"><input className={inputClass} type="number" min="1" step="1" required value={amount} onChange={(event) => setAmount(event.target.value)} /></Field>
              <Field label="Fictional payee name"><input className={inputClass} required value={payeeName} onChange={(event) => setPayeeName(event.target.value)} /></Field>
              <Field label="Fictional UPI ID"><input className={inputClass} required value={payeeUpiId} onChange={(event) => setPayeeUpiId(event.target.value)} /></Field>
              <Field label="Seat hold (hours)"><input className={inputClass} type="number" min="0" step="1" required value={seatHoldHours} onChange={(event) => setSeatHoldHours(event.target.value)} /></Field>
            </div>}
          </>
          </fieldset>
        )}
        <div className="flex justify-end gap-2"><button type="button" className={buttonClass} onClick={onClose}>Cancel</button><button type="submit" className={`${buttonClass} border-accent bg-accent text-on-inverse`}>Save event</button></div>
      </form>
    </div>
  );
}

function FestivalEditor({
  existing,
  state,
  viewer,
  onClose,
}: {
  existing: Festival | null;
  state: AdminData;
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
  const { notify } = useAdminFeedback();

  const { actions } = useAdminData();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    const result = await (existing
      ? actions.updateFestival(context(viewer), { festivalId: existing.id, changes: draft })
      : actions.createFestival(context(viewer), draft));
    if (!result.ok) notify({ tone: "error", message: result.message });
    else {
      notify({ tone: "success", message: existing ? "Festival updated." : "Festival created." });
      onClose();
    }
  }

  return (
    <div>
      <h2 className="serif mb-5 text-2xl font-semibold" tabIndex={-1}>
        {existing ? "Edit festival" : "Create festival"}
      </h2>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <Field label="Name (English, required)" hint="Required; used as the festival's primary name."><input className={inputClass} required value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="Name (Telugu, optional)" hint="Optional Telugu name."><input className={inputClass} value={nameTe} onChange={(event) => setNameTe(event.target.value)} /></Field>
        <Field label="Tagline (English)"><input className={inputClass} value={tagline} onChange={(event) => setTagline(event.target.value)} /></Field>
        <Field label="Tagline (Telugu, optional)"><input className={inputClass} value={taglineTe} onChange={(event) => setTaglineTe(event.target.value)} /></Field>
        <Field label="Term"><select className={inputClass} value={termId} onChange={(event) => setTermId(event.target.value)}>{state.terms.map((term) => <option key={term.id} value={term.id}>{term.label}</option>)}</select></Field>
        <Field label="Description (English, required)" hint="Required; describe the festival for visitors."><textarea className={`${inputClass} min-h-20 py-2`} required value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
        <Field label="Description (Telugu, optional)" hint="Optional Telugu translation."><textarea className={`${inputClass} min-h-20 py-2`} value={descriptionTe} onChange={(event) => setDescriptionTe(event.target.value)} /></Field>
        <Field label="Starts at"><input className={inputClass} type="datetime-local" required value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></Field>
        <Field label="Ends at"><input className={inputClass} type="datetime-local" required value={endsAt} onChange={(event) => setEndsAt(event.target.value)} /></Field>
        <Field label="Gallery URL (HTTPS)"><input className={inputClass} type="url" value={galleryUrl} onChange={(event) => setGalleryUrl(event.target.value)} /></Field>
        <Field label="Volunteer override"><select className={inputClass} value={override} onChange={(event) => setOverride(event.target.value as TimeWindow["override"])}><option value="auto">Auto</option><option value="open">Open</option><option value="closed">Closed</option></select></Field>
        <Field label="Volunteer signups open"><input className={inputClass} type="datetime-local" required value={opensAt} onChange={(event) => setOpensAt(event.target.value)} /></Field>
        <Field label="Volunteer signups close"><input className={inputClass} type="datetime-local" required value={closesAt} onChange={(event) => setClosesAt(event.target.value)} /></Field>
        <div className="flex justify-end gap-2 sm:col-span-2"><button className={buttonClass} type="button" onClick={onClose}>Cancel</button><button className={`${buttonClass} border-accent bg-accent text-on-inverse`} type="submit">Save festival</button></div>
      </form>
    </div>
  );
}

function FestivalsTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const { data: state, actions } = useAdminData();
  const [query, setQuery] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);
  const [mode, setMode] = useState<
    { kind: "festival"; id?: string }
    | { kind: "event"; festivalId: string; id?: string }
  >({ kind: "festival" });
  const [formExpanded, setFormExpanded] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<
    { kind: "festival"; id: string; label: string }
    | { kind: "event"; id: string; label: string }
    | null
  >(null);
  const formRef = useRef<HTMLDivElement>(null);
  const { notify } = useAdminFeedback();
  const filteredFestivals = state.festivals.filter((festival) =>
    (showDeleted || festival.deletedAt === null)
    && `${festival.name.en} ${festival.slug}`.toLowerCase().includes(query.toLowerCase()),
  );
  const festivalsForCards = filteredFestivals;

  useEffect(() => {
    if (mode.id && formExpanded) formRef.current?.querySelector<HTMLElement>("h2")?.focus();
  }, [formExpanded, mode]);

  async function showResult<T>(
    pendingResult: Promise<{ ok: true; data: T } | { ok: false; message: string }>,
    successMessage: string,
  ): Promise<void> {
    const result = await pendingResult;
    notify(result.ok
      ? { tone: "success", message: successMessage }
      : { tone: "error", message: result.message });
  }

  function cancelEdit() {
    setMode({ kind: "festival" });
    setFormExpanded(true);
  }

  function switchMode(nextMode: typeof mode) {
    setMode(nextMode);
    setFormExpanded(true);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    if (deleteTarget.kind === "festival") {
      void showResult(actions.softDeleteFestival(context(viewer), { festivalId: deleteTarget.id }), "Festival soft deleted.");
    } else {
      void showResult(actions.softDeleteEvent(context(viewer), { eventId: deleteTarget.id }), "Event soft deleted.");
    }
    setDeleteTarget(null);
  }

  return (
    <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <SurfaceCard className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        <button
          type="button"
          className={`${buttonClass} mb-4 w-full justify-between lg:hidden`}
          aria-expanded={formExpanded}
          onClick={() => setFormExpanded((expanded) => !expanded)}
        >
          <span>{mode.kind === "festival" ? "Festival form" : "Event form"}</span>
          <span aria-hidden="true">{formExpanded ? "−" : "+"}</span>
        </button>
        <div ref={formRef} className={formExpanded ? "block" : "hidden lg:block"}>
          {mode.kind === "festival" ? (
            <FestivalEditor
              key={mode.id ?? "new-festival"}
              existing={state.festivals.find((festival) => festival.id === mode.id) ?? null}
              state={state}
              viewer={viewer}
              onClose={cancelEdit}
            />
          ) : (
            <EventEditor
              key={mode.id ?? `new-event-${mode.festivalId}`}
              existing={state.events.find((event) => event.id === mode.id) ?? null}
              festivals={state.festivals}
              viewer={viewer}
              initialFestivalId={mode.festivalId}
              onClose={cancelEdit}
            />
          )}
        </div>
      </SurfaceCard>
      <div className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="serif text-2xl font-semibold">All festivals ({festivalsForCards.length})</h2>
          <div className="grid w-full gap-3 sm:grid-cols-[minmax(12rem,1fr)_auto] sm:items-end">
            <Field label="Search festivals"><input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or slug" /></Field>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={showDeleted} onChange={(event) => setShowDeleted(event.target.checked)} />
              Show deleted
            </label>
          </div>
        </div>
        {festivalsForCards.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title={state.festivals.length === 0 ? "No festivals yet." : "No festivals match this search."}
              description="Create a festival using the form to get started."
            />
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {festivalsForCards.map((festival) => {
              const festivalEvents = state.events.filter((event) =>
                event.festivalId === festival.id && (showDeleted || event.deletedAt === null));
              const term = state.terms.find((item) => item.id === festival.termId)?.label ?? festival.termId;
              return (
                <SurfaceCard key={festival.id} className={festival.deletedAt ? "opacity-60" : ""}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="serif text-xl font-semibold">{festival.name.en}</h3>
                      {festival.name.te && <Te className="mt-1 text-muted">{festival.name.te}</Te>}
                      <p className="mt-2 text-sm text-muted">
                        {festival.slug} · {term} · {formatIST(festival.startsAt, { dateStyle: "medium" })}
                        {" – "}{formatIST(festival.endsAt, { dateStyle: "medium" })}
                      </p>
                    </div>
                    {festival.deletedAt && <StatusBadge status="deleted" />}
                  </div>
                  <div className="mt-4 flex flex-wrap items-end gap-2">
                    {editable && !festival.deletedAt && (
                      <Field label="Volunteer">
                        <select
                          className={`${inputClass} min-h-11 w-auto`}
                          value={festival.volunteerWindow.override}
                          onChange={(event) => void showResult(actions.setWindowOverride(context(viewer), {
                            festivalId: festival.id,
                            kind: "volunteer",
                            window: { ...festival.volunteerWindow, override: event.target.value as TimeWindow["override"] },
                          }), "Volunteer window updated.")}
                        >
                          <option value="auto">Auto</option><option value="open">Open</option><option value="closed">Closed</option>
                        </select>
                      </Field>
                    )}
                    {editable && <button className={buttonClass} type="button" onClick={() => switchMode({ kind: "festival", id: festival.id })}>Edit</button>}
                    {editable && (festival.deletedAt
                      ? <button className={buttonClass} type="button" onClick={() => void showResult(actions.restoreFestival(context(viewer), { festivalId: festival.id }), "Festival restored.")}>Restore</button>
                      : <button className={buttonClass} type="button" onClick={() => setDeleteTarget({ kind: "festival", id: festival.id, label: festival.name.en })}>Soft delete</button>)}
                    <Link className="btn bgh inline-flex items-center justify-center" href={`/events#festival-${encodeURIComponent(festival.id)}`}>Open</Link>
                  </div>
                  <details className="mt-4 border-t border-border pt-3">
                    <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Events ({festivalEvents.length})</summary>
                    {festivalEvents.length === 0 ? (
                      <p className="py-2 text-sm text-muted">No events have been added.</p>
                    ) : (
                      <ul className="divide-y divide-border">
                        {festivalEvents.map((event) => (
                          <li key={event.id} className={`flex flex-wrap items-center justify-between gap-3 py-3 ${event.deletedAt ? "opacity-60" : ""}`}>
                            <div className="min-w-0">
                              <p className="font-semibold">{event.title.en}</p>
                              <p className="text-sm text-muted">{formatIST(event.startsAt)}</p>
                            </div>
                            <StatusBadge
                              status={event.deletedAt ? "deleted" : getEventDisplayStatus(event, new Date())}
                            />
                            <div className="flex flex-wrap gap-2">
                              {editable && !event.deletedAt && (
                                <label className="grid gap-1 text-xs font-semibold">
                                  Status
                                  <select
                                    aria-label={`Set status for ${event.title.en}`}
                                    className={`${inputClass} min-h-11 w-auto`}
                                    value={event.manualStatus ?? ""}
                                    onChange={(change) => void showResult(actions.setManualStatus(context(viewer), {
                                      eventId: event.id,
                                      status: change.target.value ? change.target.value as ManualStatus : null,
                                      statusNote: event.statusNote,
                                      overrideStartsAt: event.overrideStartsAt,
                                      overrideEndsAt: event.overrideEndsAt,
                                    }), "Event status updated.")}
                                  >
                                    <option value="">None</option><option value="delayed">Delayed</option><option value="rescheduled">Rescheduled</option><option value="cancelled">Cancelled</option>
                                  </select>
                                </label>
                              )}
                              {editable && <button className={buttonClass} type="button" onClick={() => switchMode({ kind: "event", festivalId: festival.id, id: event.id })}>Edit</button>}
                              {editable && (event.deletedAt
                                ? <button className={buttonClass} type="button" onClick={() => void showResult(actions.restoreEvent(context(viewer), { eventId: event.id }), "Event restored.")}>Restore</button>
                                : <button className={buttonClass} type="button" onClick={() => setDeleteTarget({ kind: "event", id: event.id, label: event.title.en })}>Soft delete</button>)}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                    {editable && !festival.deletedAt && (
                      <button
                        className={`${buttonClass} mt-3`}
                        type="button"
                        onClick={() => switchMode({ kind: "event", festivalId: festival.id })}
                      >
                        Add event
                      </button>
                    )}
                  </details>
                </SurfaceCard>
              );
            })}
          </div>
        )}
        {!editable && <p className="mt-4 text-sm text-muted">Advisor view · read only.</p>}
      </div>
      <UIKitModal open={deleteTarget !== null} onClose={() => setDeleteTarget(null)} ariaLabel="Confirm soft delete">
        <h2 className="serif text-2xl font-semibold">Soft delete {deleteTarget?.kind}?</h2>
        <p className="mt-3 text-sm text-muted">{deleteTarget?.label} will be hidden from public pages but can be restored later.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button className={buttonClass} type="button" onClick={() => setDeleteTarget(null)}>Cancel</button>
          <button className={`${buttonClass} border-accent bg-accent text-on-inverse`} type="button" onClick={confirmDelete}>Soft delete</button>
        </div>
      </UIKitModal>
    </section>
  );
}

function RegistrationsTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const { data: state, actions } = useAdminData();
  const [eventId, setEventId] = useState(state.events.find((event) => event.deletedAt === null)?.id ?? "");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const event = state.events.find((item) => item.id === eventId);
  const registrations = state.registrations.filter((item) => item.eventId === eventId);
  const visible = registrations.filter((item) => `${item.userName} ${item.userEmail}`.toLowerCase().includes(query.toLowerCase()));
  const capacity = event?.registration && "maxCapacity" in event.registration ? event.registration.maxCapacity : null;
  const now = new Date().toISOString();
  const yearsSummary = years.map((year) => ({ year, count: registrations.filter((item) => item.year === year && item.status === "active").length }));

  async function exportRows() {
    if (!event) return;
    const rows: unknown[][] = [
      ["Name", "Email", "Year", "Status", "Payment", "Checked in"],
      ...visible.map((row) => [row.userName, row.userEmail, row.year, row.status, row.payment?.status ?? "not_required", row.checkedInAt ? "Yes" : "No"]),
    ];
    if (isDemoMode) {
      const result = await actions.recordExport(context(viewer), { label: event.title.en, entityId: event.id, rowCount: visible.length });
      if (!result.ok) { setMessage(result.message); return; }
      downloadCsv(`${event.id}-${istDateKey(now)}.csv`, rows);
    } else {
      downloadCsv(`${event.id}-${istDateKey(now)}.csv`, rows);
      const result = await actions.recordExport(context(viewer), { label: event.title.en, entityId: event.id, rowCount: visible.length });
      if (!result.ok) { setMessage(result.message); return; }
    }
    setMessage(`Exported ${visible.length} registrations.`);
  }

  function changeFlag(registrationId: string, operation: "verify" | "reject" | "check_in" | "undo_check_in") {
    void actions.adminSetRegistrationFlags(context(viewer), { registrationId, operation }).then((result) => {
      setMessage(result.ok ? "Registration updated." : result.message);
    });
  }
  function changePayment(registrationId: string, decision: "verify" | "reject" | "reopen" | "refunded") {
    void actions.setPayment({ registrationId, decision }).then((result) => {
      setMessage(result.ok ? "Payment updated." : result.message);
    });
  }
  return (
    <section>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Event"><select className={inputClass} value={eventId} onChange={(event) => setEventId(event.target.value)}>{state.events.filter((item) => item.deletedAt === null).map((item) => <option key={item.id} value={item.id}>{item.title.en}</option>)}</select></Field>
        <Field label="Search name or email"><input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} /></Field>
        <div className="flex items-end"><button className={buttonClass} type="button" disabled={!editable || !event} onClick={() => void exportRows()}>Export CSV</button></div>
      </div>
      {event && <div className="mt-4 grid gap-2 border border-border bg-surface p-3 sm:grid-cols-2 lg:grid-cols-6">
        {yearsSummary.map((item) => <p key={item.year} className="text-sm"><strong>{item.year}</strong> · {item.count}</p>)}
        <p className="text-sm"><strong>Seats</strong> · {event.registration.mode === "external" ? "Not tracked here" : event.registration.mode === "none" ? "Not applicable" : `${seatsTaken(event, registrations, now)} / ${capacity === null ? "∞" : capacity}`}</p>
      </div>}
      <AdminDataTable
        label="Registrations table"
        rows={visible}
        rowKey={(registration) => registration.id}
        columns={[
          { id: "participant", header: "Participant", cell: () => null },
          { id: "year", header: "Year", cell: () => null },
          { id: "status", header: "Status", cell: () => null },
          { id: "payment", header: "Payment", cell: () => null },
          { id: "checkin", header: "Check-in", cell: () => null },
          { id: "actions", header: "Admin actions", cell: () => null },
        ]}
        emptyTitle="No registrations found."
        renderRow={(registration) => (
          <RegistrationRow
            key={registration.id}
            registration={registration}
            editable={editable}
            viewer={viewer}
            onAction={changeFlag}
            onPayment={changePayment}
            realMode={!isDemoMode}
            setMessage={setMessage}
          />
        )}
      />
      <h3 className="mt-6 font-semibold">Refund pending</h3>
      <ul className="mt-2 space-y-2">{registrations.filter((item) => item.payment?.status === "refund_pending").map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 border border-border p-3 text-sm">{item.userName} · ₹{item.payment?.amountInr} · withdrawn {item.withdrawnAt ? formatIST(item.withdrawnAt) : ""}{editable && !isDemoMode && <button className={buttonClass} type="button" onClick={() => changePayment(item.id, "refunded")}>Mark refunded</button>}</li>)}</ul>
      {message && <ActionNotice error={message.includes("cannot") || message.includes("must")}>{message}</ActionNotice>}
      {!editable && <p className="mt-3 text-sm text-muted">Advisor view · read only.</p>}
    </section>
  );
}

function RegistrationRow({
  registration,
  editable,
  viewer,
  onAction,
  onPayment,
  realMode,
  setMessage,
}: {
  registration: Registration;
  editable: boolean;
  viewer: Viewer;
  onAction: (id: string, op: "verify" | "reject" | "check_in" | "undo_check_in") => void;
  onPayment: (id: string, decision: "verify" | "reject" | "reopen" | "refunded") => void;
  realMode: boolean;
  setMessage: (message: string) => void;
}) {
  const { actions } = useAdminData();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(registration.userName);
  const [email, setEmail] = useState(registration.userEmail);
  const [year, setYear] = useState<AcademicYear>(registration.year);
  const [error, setError] = useState("");
  const muted = registration.status === "withdrawn";
  async function save() {
    const result = await actions.adminUpdateRegistration(context(viewer), {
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
  return <tr className={`border-b border-border ${muted ? "opacity-50" : ""}`}>
    <td className="px-3 py-3">{editing ? <div className="min-w-60 space-y-1">
      <input className="min-h-11 w-full border border-border-strong bg-bg px-2" aria-label="Participant name" value={name} onChange={(event) => setName(event.target.value)} />
      <input className="min-h-11 w-full border border-border-strong bg-bg px-2" aria-label="Participant demo email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      {error && <ActionNotice error>{error}</ActionNotice>}
    </div> : <><strong>{registration.userName}</strong><div className="text-xs text-muted">{registration.userEmail}</div></>}</td>
    <td className="px-3 py-3">{editing ? <select aria-label="Academic year" className="min-h-11 border border-border-strong bg-bg px-2" value={year} onChange={(event) => setYear(event.target.value as AcademicYear)}>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select> : registration.year}</td>
    <td className="px-3 py-3">{registration.status}</td>
    <td className="px-3 py-3">{registration.payment?.status ?? "Not required"}{registration.payment?.utr && <div className="font-mono text-xs text-muted">UTR {registration.payment.utr}</div>}</td>
    <td className="px-3 py-3">{registration.checkedInAt ? `Checked in · ${formatIST(registration.checkedInAt)}` : "Not checked in"}</td>
    <td className="px-3 py-3"><div className="flex flex-wrap gap-2">
      {editable && (registration.payment?.status === "pending_verification" || (realMode && registration.payment?.status === "verified")) && (
        <button className={buttonClass} type="button" onClick={() => onPayment(registration.id, registration.payment?.status === "verified" ? "reopen" : "verify")}>UPI Verified{registration.payment?.status === "verified" ? " ✓" : ""}</button>
      )}
      {editable && registration.payment?.status === "pending_verification" && <>
        <button className={buttonClass} type="button" onClick={() => onAction(registration.id, "reject")}>Reject</button>
      </>}
      {editable && registration.status === "active" && <button className={buttonClass} type="button" onClick={() => onAction(registration.id, registration.checkedInAt ? "undo_check_in" : "check_in")}>{registration.checkedInAt ? "Undo Check-In" : "Door Check-In"}</button>}
      {editable && registration.status === "active" && <button className={buttonClass} type="button" onClick={() => {
        void actions.adminWithdrawRegistration(context(viewer), { registrationId: registration.id }).then((result) => {
          setMessage(result.ok ? "Registration withdrawn by admin." : result.message);
        });
      }}>Withdraw</button>}
      {editable && (editing
        ? <><button className={buttonClass} type="button" onClick={save}>Save edit</button><button className={buttonClass} type="button" onClick={() => setEditing(false)}>Cancel edit</button></>
        : realMode ? null : <button className={buttonClass} type="button" onClick={() => setEditing(true)}>Edit</button>)}
    </div></td>
  </tr>;
}

function TeamsTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const { data: state, actions } = useAdminData();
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

  async function generate() {
    if (!event) return;
    if (teamSet?.published && !window.confirm("Teams are published. Regenerate and replace the published set?")) return;
    const numberSeed = seed.trim()
      ? Number(seed)
      : crypto.getRandomValues(new Uint32Array(1))[0] % 2147483647 + 1;
    if (!Number.isSafeInteger(numberSeed) || numberSeed < 1 || numberSeed > 2147483647) {
      setResultMessage("Seed must be a whole number between 1 and 2147483647.");
      return;
    }
    const outcome = await actions.generateTeams(context(viewer), {
      eventId,
      teamCount: Number(teamCount),
      seed: numberSeed,
      confirmRegenerate: Boolean(teamSet?.published),
    });
    setResultMessage(outcome.ok ? `Draft generated with seed ${numberSeed}.` : outcome.message);
  }

  async function savePlacements() {
    const saved = await actions.saveResult(context(viewer), {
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
        {event && <p className="self-end pb-3 text-sm text-muted">{event.registration.mode === "self_teams" ? "Self-formed teams" : "Core-team draft"}</p>}
      </div>
      {core && <>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Field label="Team count"><input className={inputClass} disabled={!editable} type="number" min="2" max="32" value={teamCount} onChange={(event) => setTeamCount(event.target.value)} /></Field>
          <Field label="Optional deterministic seed"><input className={inputClass} disabled={!editable} type="number" step="1" value={seed} onChange={(event) => setSeed(event.target.value)} placeholder="Blank = random seed" /></Field>
          {editable && <div className="flex items-end"><button className={buttonClass} type="button" onClick={() => void generate()}>Generate snake draft</button></div>}
        </div>
        {teamSet && <DraftPreview teamSet={teamSet} eventId={eventId} viewer={viewer} editable={editable} />}
        {teamSet && editable && <div className="mt-3 flex items-center gap-3">
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={teamSet.published} onChange={(event) => {
            void actions.publishTeams(context(viewer), { eventId, published: event.target.checked }).then((outcome) => {
              setResultMessage(outcome.ok ? (event.target.checked ? "Teams published." : "Teams unpublished.") : outcome.message);
            });
          }} /> Publish teams</label>
          {teamSet.seed !== null && <span className="text-sm text-muted">Seed: {teamSet.seed}</span>}
        </div>}
      </>}
      {!core && teamSet && <SelfTeams teamSet={teamSet} eventId={eventId} viewer={viewer} editable={editable} />}
      {!teamSet && !core && <p className="mt-4 text-sm text-muted">No self-formed teams have registered for this event yet.</p>}
      <div className="mt-8 border-t border-border pt-5">
        <h3 className="serif text-xl font-semibold">Results &amp; Winners</h3>
        <p className="mt-1 text-sm text-muted">Ranked placements can be published on the event detail page.</p>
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
          <button className={buttonClass} type="button" onClick={() => void savePlacements()}>Save results</button>
          {result && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={result.published} onChange={(event) => {
            void actions.publishResult(context(viewer), { eventId, published: event.target.checked }).then((outcome) => {
              setResultMessage(outcome.ok ? "Result publication updated." : outcome.message);
            });
          }} /> Publish results</label>}
        </div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Result summary (English)"><textarea disabled={!editable} className={`${inputClass} min-h-20 py-2`} value={currentSummary.en} onChange={(event) => setSummaryDrafts((all) => ({ ...all, [eventId]: { ...currentSummary, en: event.target.value } }))} /></Field>
          <Field label="Result summary (Telugu, optional)"><textarea disabled={!editable} className={`${inputClass} min-h-20 py-2`} value={currentSummary.te ?? ""} onChange={(event) => setSummaryDrafts((all) => ({ ...all, [eventId]: { ...currentSummary, te: event.target.value } }))} /></Field>
        </div>
      </div>
      {resultMessage && <ActionNotice error={resultMessage.includes("must") || resultMessage.includes("cannot")}>{resultMessage}</ActionNotice>}
      {!editable && <p className="mt-3 text-sm text-muted">Advisor view · read only.</p>}
    </section>
  );
}

function DraftPreview({ teamSet, eventId, viewer, editable }: { teamSet: TeamSet; eventId: string; viewer: Viewer; editable: boolean }) {
  const { data: state, actions } = useAdminData();
  const [message, setMessage] = useState("");
  const report = balanceReport(teamSet.teams);
  return <>
    <div className="mt-5 grid gap-3 md:grid-cols-2">
      {teamSet.teams.map((team) => <article key={team.id} className="border border-border bg-surface p-4">
        <h3 className="font-semibold">{team.name} <span className="text-xs text-muted">({team.members.length})</span></h3>
        <ul className="mt-2 divide-y divide-border">{team.members.map((member) => <li key={member.userId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
          <span>{member.name} · {member.year} · Skill {member.skill ?? "—"}</span>
          {editable && <label className="text-xs">Move to
            <select className="ml-1 min-h-11 border border-border-strong bg-bg px-2" value={team.id} onChange={(event) => {
              void actions.moveTeamMember(context(viewer), { eventId, userId: member.userId, toTeamId: event.target.value }).then((response) => {
                setMessage(response.ok ? "Player moved." : response.message);
              });
            }}>
              {teamSet.teams.map((target) => <option key={target.id} value={target.id}>{target.name}</option>)}
            </select>
          </label>}
        </li>)}</ul>
      </article>)}
    </div>
    <DataTable label="Draft balance report"><table className="w-full min-w-[620px] border-collapse text-sm"><thead><tr><TableHead>Team</TableHead>{years.map((year) => <TableHead key={year}>{year}</TableHead>)}<TableHead>Skill sum</TableHead></tr></thead><tbody>
      {report.map((row) => <tr className="border-b border-border" key={row.teamId}><td className="px-3 py-2">{row.teamName}</td>{years.map((year) => <td className="px-3 py-2" key={year}>{row.yearCounts[year]}</td>)}<td className="px-3 py-2">{row.skillSum}</td></tr>)}
    </tbody></table></DataTable>
    {message && <ActionNotice error={message.includes("cannot") || message.includes("not found")}>{message}</ActionNotice>}
    {!state.registrations.some((registration) => registration.eventId === eventId && registration.status === "active") && <ActionNotice error>No active registrations for this event.</ActionNotice>}
  </>;
}

function SelfTeams({ teamSet, eventId, viewer, editable }: { teamSet: TeamSet; eventId: string; viewer: Viewer; editable: boolean }) {
  const { actions } = useAdminData();
  const [message, setMessage] = useState("");
  return <div className="mt-4 grid gap-3 md:grid-cols-2">{teamSet.teams.map((team) => <article key={team.id} className="border border-border p-4">
    <h3 className="font-semibold">{team.name}</h3>
    <label className="mt-2 block text-sm">Captain
      <select disabled={!editable} className={inputClass} value={team.captainUserId ?? ""} onChange={(event) => {
        void actions.reassignCaptain(context(viewer), { eventId, teamId: team.id, userId: event.target.value }).then((outcome) => {
          setMessage(outcome.ok ? "Captain reassigned." : outcome.message);
        });
      }}>
        <option value="">No captain</option>{team.members.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}
      </select>
    </label>
    <ul className="mt-2 space-y-1 text-sm">{team.members.map((member) => <li key={member.userId} className="flex min-h-11 items-center justify-between gap-2">{member.name} · {member.year}
      {editable && <button className={buttonClass} type="button" onClick={() => {
        void actions.adminRemoveTeamMember(context(viewer), { eventId, teamId: team.id, userId: member.userId }).then((outcome) => {
          setMessage(outcome.ok ? "Team member removed." : outcome.message);
        });
      }}>Remove</button>}
    </li>)}</ul>
  </article>)}
  {message && <div className="md:col-span-2"><ActionNotice error={message.includes("not found") || message.includes("must")}>{message}</ActionNotice></div>}
  </div>;
}

function VolunteersTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const { data: state, actions } = useAdminData();
  const [festivalId, setFestivalId] = useState(state.festivals[0]?.id ?? "");
  const [area, setArea] = useState<VolunteerArea | "">("");
  const [message, setMessage] = useState("");
  const festival = state.festivals.find((item) => item.id === festivalId);
  const volunteers = state.volunteers.filter((item) => item.festivalId === festivalId && (!area || item.area === area));
  async function changeOverride(value: TimeWindow["override"]) {
    if (!festival) return;
    const outcome = await actions.setWindowOverride(context(viewer), {
      festivalId,
      kind: "volunteer",
      window: { ...festival.volunteerWindow, override: value },
    });
    setMessage(outcome.ok ? `Volunteer window set to ${value}.` : outcome.message);
  }
  async function exportVolunteers() {
    if (!festival) return;
    const rows: unknown[][] = [
      ["Name", "Email", "Preferred area", "Signed up", "Withdrawn"],
      ...volunteers.map((item) => [item.userName, item.userEmail, item.area, formatIST(item.createdAt), item.withdrawnAt ? "Yes" : "No"]),
    ];
    if (isDemoMode) {
      const response = await actions.recordExport(context(viewer), { label: `${festival.name.en} volunteers`, entityId: festival.id, rowCount: volunteers.length });
      if (!response.ok) { setMessage(response.message); return; }
      downloadCsv(`${festival.slug}-volunteers-${istDateKey(new Date())}.csv`, rows);
    } else {
      downloadCsv(`${festival.slug}-volunteers-${istDateKey(new Date())}.csv`, rows);
      const response = await actions.recordExport(context(viewer), { label: `${festival.name.en} volunteers`, entityId: festival.id, rowCount: volunteers.length });
      if (!response.ok) { setMessage(response.message); return; }
    }
    setMessage(`Exported ${volunteers.length} volunteers.`);
  }
  return <section>
    <div className="grid gap-3 sm:grid-cols-3">
      <Field label="Festival"><select className={inputClass} value={festivalId} onChange={(event) => setFestivalId(event.target.value)}>{state.festivals.map((item) => <option key={item.id} value={item.id}>{item.name.en}</option>)}</select></Field>
      <Field label="Preferred area"><select className={inputClass} value={area} onChange={(event) => setArea(event.target.value as VolunteerArea | "")}><option value="">All areas</option>{areas.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}</select></Field>
      {editable ? <Field label="Volunteer window override"><select className={inputClass} value={festival?.volunteerWindow.override ?? "auto"} onChange={(event) => void changeOverride(event.target.value as TimeWindow["override"])}><option value="auto">Auto</option><option value="open">Open</option><option value="closed">Closed</option></select></Field> : <p className="self-end pb-3 text-sm">Window: {festival?.volunteerWindow.override}</p>}
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-border bg-surface p-3">
      <p className="text-sm"><strong>Community members</strong> · {state.communityMembers.filter((member) => member.leftAt === null).length}</p>
      {editable && <button className={buttonClass} type="button" onClick={() => void exportVolunteers()}>Export CSV</button>}
    </div>
    <AdminDataTable
      label="Volunteers table"
      rows={volunteers}
      rowKey={(item) => item.id}
      columns={[
        { id: "name", header: "Name", cell: (item) => item.userName },
        { id: "email", header: "Email", cell: (item) => item.userEmail },
        { id: "area", header: "Area", cell: (item) => item.area.replaceAll("_", " ") },
        { id: "signed-up", header: "Signed up", cell: (item) => formatIST(item.createdAt) },
        { id: "status", header: "Status", cell: (item) => item.withdrawnAt ? "Withdrawn" : "Active" },
      ]}
      emptyTitle="No volunteers found."
    />
    <h3 className="mt-7 font-semibold">Alumni approvals</h3>
    <DataTable label="Pending alumni profiles"><table className="w-full min-w-[700px] border-collapse text-sm"><thead><tr><TableHead>Name</TableHead><TableHead>Batch</TableHead><TableHead>Organization</TableHead><TableHead>Submitted</TableHead><TableHead>Review</TableHead></tr></thead><tbody>
      {state.alumni.filter((profile) => profile.status === "pending").map((profile) => <tr className="border-b border-border" key={profile.id}><td className="px-3 py-3">{profile.name}</td><td className="px-3 py-3">{profile.batch}</td><td className="px-3 py-3">{profile.org}</td><td className="px-3 py-3">{formatIST(profile.submittedAt)}</td><td className="px-3 py-3"><div className="flex gap-2">{editable && <>
        <button className={buttonClass} type="button" onClick={() => { void actions.approveAlumni(context(viewer), { profileId: profile.id }).then((outcome) => setMessage(outcome.ok ? "Alumni profile approved." : outcome.message)); }}>Approve</button>
        <button className={buttonClass} type="button" onClick={() => { void actions.rejectAlumni(context(viewer), { profileId: profile.id }).then((outcome) => setMessage(outcome.ok ? "Alumni profile rejected." : outcome.message)); }}>Reject</button>
      </>}</div></td></tr>)}
    </tbody></table></DataTable>
    {message && <ActionNotice>{message}</ActionNotice>}
    {!editable && <p className="mt-3 text-sm text-muted">Advisor view · read only.</p>}
  </section>;
}

function ComplaintsTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const { actions } = useAdminData();
  const [channel, setChannel] = useState<"all" | "confidential" | "anonymous">("all");
  const [status, setStatus] = useState<ComplaintStatus | "">("");
  const [selectedId, setSelectedId] = useState("");
  const [message, setMessage] = useState("");
  if (!isDemoMode) {
    // [DEV-PLACEHOLDER] remove in Prompt 5b
    return <p className="text-sm text-muted">Complaints arrive in the next step.</p>;
  }
  const complaintRows = listComplaintsFor(viewer);
  const filtered = complaintRows.filter((item) => (channel === "all" || item.channel === channel) && (!status || item.status === status));
  const selected = complaintRows.find((item) => item.id === selectedId);
  function updateStatus(next: ComplaintStatus) {
    if (!selected) return;
    void actions.setComplaintStatus(context(viewer), { complaintId: selected.id, status: next }).then((outcome) => {
      setMessage(outcome.ok ? `Complaint marked ${next}.` : outcome.message);
    });
  }
  return <section>
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Channel"><select className={inputClass} value={channel} onChange={(event) => setChannel(event.target.value as typeof channel)}><option value="all">All channels</option><option value="confidential">Confidential</option><option value="anonymous">Anonymous</option></select></Field>
        <Field label="Status"><select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as ComplaintStatus | "")}><option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</select></Field>
      </div>
      <DataTable label="Complaints inbox"><table className="w-full min-w-[580px] border-collapse text-sm"><thead><tr><TableHead>Channel</TableHead><TableHead>Target</TableHead><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead>Read</TableHead></tr></thead><tbody>
        {filtered.map((item) => <tr key={item.id} className={`border-b border-border ${selectedId === item.id ? "bg-surface" : ""}`}>
          <td className="px-3 py-3"><button className="min-h-11 text-left font-semibold underline underline-offset-2" type="button" aria-haspopup="dialog" aria-label={`Open ${item.channel} complaint details`} onClick={() => setSelectedId(item.id)}>{item.channel}</button></td>
          <td className="px-3 py-3">{item.target}</td>
          <td className="px-3 py-3">{item.channel === "anonymous" ? item.createdDate : formatIST(item.createdAt)}</td>
          <td className="px-3 py-3">{item.status}</td><td className="px-3 py-3">{item.readAt ? "Read" : "Unread"}</td>
        </tr>)}
      </tbody></table></DataTable>
      {message && <ActionNotice error={message.includes("cannot")}>{message}</ActionNotice>}
    </div>
    <Drawer open={Boolean(selected)} onClose={() => setSelectedId("")} ariaLabel="Complaint details" className="max-w-xl">
      {selected && <>
        <div className="flex items-start justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wide text-muted">{selected.channel} · {selected.target}</p><h3 className="serif mt-1 text-xl font-semibold">Complaint detail</h3></div><button className={buttonClass} type="button" onClick={() => setSelectedId("")}>Close</button></div>
        {selected.target === "core_member" && <p className="mt-3 border-l-4 border-accent bg-bg p-3 text-sm">Routed directly to the Faculty Advisor (hidden from student core admins)</p>}
        {selected.channel === "confidential" && <p className="mt-3 text-sm">From {selected.submittedBy.name} · {selected.submittedBy.email}</p>}
        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">{selected.body}</p>
        {selected.readAt && <p className="mt-3 text-xs text-muted">Read by {selected.readBy?.name ?? "admin"} · {formatIST(selected.readAt)}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {!selected.readAt && <button className={buttonClass} type="button" onClick={() => {
            void actions.markComplaintRead(context(viewer), { complaintId: selected.id }).then((response) => {
              setMessage(response.ok ? "Marked read." : response.message);
            });
          }}>Mark read</button>}
          {editable && <select aria-label="Update complaint status" className="min-h-11 border border-border-strong bg-bg px-2" value={selected.status} onChange={(event) => updateStatus(event.target.value as ComplaintStatus)}>{statuses.map((item) => <option key={item} value={item}>{item}</option>)}</select>}
          {editable && selected.route === "core_admins" && <button className={buttonClass} type="button" onClick={() => {
            void actions.escalateComplaint(context(viewer), { complaintId: selected.id }).then((response) => {
              setMessage(response.ok ? "Escalated to the Faculty Advisor." : response.message);
              if (response.ok) setSelectedId("");
            });
          }}>Escalate to Faculty Advisor</button>}
        </div>
        {!editable && <p className="mt-4 text-xs text-muted">Advisor view · read-only complaints.</p>}
      </>}
    </Drawer>
    <p className="mt-3 text-xs text-muted">Complaints are never deletable or exportable. Complaint text and submitter details are never written to the audit log.</p>
  </section>;
}

function CommitteeAuditTab({ viewer, editable }: { viewer: Viewer; editable: boolean }) {
  const { data: state, actions } = useAdminData();
  const [entity, setEntity] = useState("");
  const [actor, setActor] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const visibleAudit = can(viewer, "view_audit") ? state.audit : [];
  const auditRows = [...visibleAudit].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .filter((item) => (!entity || item.entity === entity) && (!actor || item.actor.name.toLowerCase().includes(actor.toLowerCase())));
  async function show<T>(responsePromise: Promise<{ ok: true; data: T } | { ok: false; message: string }>, success: string) {
    const response = await responsePromise;
    setMessage(response.ok ? success : response.message);
  }
  return <section>
    <h3 className="serif text-xl font-semibold">Core committee</h3>
    {editable && <form className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={async (event) => {
      event.preventDefault();
      const response = await actions.addCommitteeMember(context(viewer), { name, email });
      setMessage(response.ok ? "Admin added." : response.message);
      if (response.ok) { setName(""); setEmail(""); }
    }}>
      <Field label="Name"><input className={inputClass} required value={name} onChange={(event) => setName(event.target.value)} /></Field>
      <Field label="Institute email"><input className={inputClass} type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
      <div className="flex items-end"><button className={buttonClass} type="submit">Add admin</button></div>
    </form>}
    <AdminDataTable
      label="Committee members"
      rows={state.committee}
      rowKey={(member) => member.id}
      columns={[
        { id: "name", header: "Name", cell: (member) => member.name },
        { id: "email", header: "Email", cell: (member) => member.email },
        { id: "role", header: "Role", cell: (member) => member.role },
        { id: "state", header: "State", cell: (member) => member.active ? "Active" : "Inactive" },
      ]}
      actions={(member) => editable && member.role === "admin" ? <div className="flex flex-wrap gap-2">
        <button className={buttonClass} type="button" onClick={() => void show(actions.setCommitteeActive(context(viewer), { memberId: member.id, active: !member.active }), member.active ? "Admin deactivated." : "Admin activated.")}>{member.active ? "Deactivate" : "Activate"}</button>
        <button className={buttonClass} type="button" onClick={() => void show(actions.removeCommitteeMember(context(viewer), { memberId: member.id }), "Admin removed.")}>Remove</button>
      </div> : null}
      emptyTitle="No committee members found."
    />
    {!editable && <p className="mt-2 text-sm text-muted">Advisor entry and committee are read only. The advisor does not count toward the minimum of 2 active admins.</p>}
    {message && <ActionNotice error={message.includes("At least") || message.includes("Use ") || message.includes("already")}>{message}</ActionNotice>}
    <div className="mt-8 border-t border-border pt-5">
      <h3 className="serif text-xl font-semibold">Audit log</h3>
      {!isDemoMode && editable && <div className="mt-3 flex flex-wrap gap-2">
        <button className={buttonClass} type="button" onClick={() => {
          void actions.exportEverything().then((response) => {
            if (!response.ok) {
              setMessage(response.message);
              return;
            }
            const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: "application/json;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `telugu-community-backup-${istDateKey(response.data.exportedAt)}.json`;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            setMessage("Everything exported.");
          });
        }}>Export everything</button>
        <button className={buttonClass} type="button" onClick={() => {
          void actions.verifyAuditChain().then((response) => {
            setMessage(response.ok
              ? response.data.brokenAtId === null
                ? `Audit chain verified (${response.data.checked} entries).`
                : `Audit chain broken at ${response.data.brokenAtId}.`
              : response.message);
          });
        }}>Verify chain</button>
      </div>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Filter by entity"><select className={inputClass} value={entity} onChange={(event) => setEntity(event.target.value)}><option value="">All entities</option>{Array.from(new Set(visibleAudit.map((item) => item.entity))).map((item) => <option key={item} value={item}>{item}</option>)}</select></Field>
        <Field label="Filter by actor"><input className={inputClass} value={actor} onChange={(event) => setActor(event.target.value)} placeholder="Name contains…" /></Field>
      </div>
      <AdminDataTable
        label="Audit log table"
        rows={auditRows}
        rowKey={(entry) => entry.id}
        columns={[
          { id: "at", header: "Changed at (IST)", cell: (entry) => formatIST(entry.at), className: "whitespace-nowrap" },
          { id: "entity", header: "Entity", cell: (entry) => `${entry.entity}${entry.entityLabel ? ` · ${entry.entityLabel}` : ""}` },
          { id: "field", header: "Field", cell: (entry) => entry.field ?? entry.action },
          { id: "change", header: "Old → new", cell: (entry) => <span className="block max-w-md break-words">{entry.oldValue ?? "—"} → {entry.newValue ?? "—"}</span> },
          { id: "actor", header: "Changed by", cell: (entry) => `${entry.actor.name} · ${entry.actor.role}` },
        ]}
        emptyTitle="No audit entries match these filters."
      />
      <p className="mt-2 text-xs text-muted">Append-only. No edit or delete controls are available.</p>
    </div>
  </section>;
}

export default function AdminWorkspace() {
  const viewer = useViewer();
  const [switchError, setSwitchError] = useState("");
  const privileged = viewer.role === "admin" || viewer.role === "advisor";
  const editable = viewer.role === "admin";
  const allowedTabs = useMemo(() => tabs.filter((tab) => {
    if (tab.id === "festivals") return can(viewer, "view_events");
    if (tab.id === "registrations") return can(viewer, "view_registrations");
    if (tab.id === "teams") return can(viewer, "view_teams");
    if (tab.id === "volunteers") return can(viewer, "view_volunteers") || can(viewer, "view_alumni");
    if (tab.id === "complaints") return viewer.role === "admin" || viewer.role === "advisor";
    return can(viewer, "view_committee") || can(viewer, "view_audit");
  }), [viewer]);

  function switchToAdmin() {
    try {
      previewAsAdmin();
      setSwitchError("");
    } catch (error) {
      setSwitchError(error instanceof Error ? error.message : "Could not switch to demo admin.");
    }
  }

  if (!privileged) return (
    <section className="mx-auto min-h-[65vh] w-full max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <PageHeader
          eyebrow="Restricted workspace"
          title="Admin access required"
          description="This workspace is for active community admins and the Faculty Advisor. The prototype uses fictional sample data; no real changes are made."
          actions={isDemoMode ? (
            <button className={`${buttonClass} border-accent bg-accent px-5 text-on-inverse`} type="button" onClick={switchToAdmin}>
              Switch to Demo Admin Preview
            </button>
          ) : undefined}
        />
        <div className="mt-6">
          <Notice tone={switchError ? "error" : "info"} title={switchError ? "Preview unavailable" : "Access restricted"}>
            {switchError || (isDemoMode
              ? "Use the demo preview to explore the committee console."
              : "Sign in with an authorized institute account to continue.")}
          </Notice>
        </div>
      </div>
    </section>
  );

  const contents: Record<TabId, ReactNode> = {
    festivals: <FestivalsTab viewer={viewer} editable={editable} />,
    registrations: <RegistrationsTab viewer={viewer} editable={editable} />,
    teams: <TeamsTab viewer={viewer} editable={editable} />,
    volunteers: <VolunteersTab viewer={viewer} editable={editable} />,
    complaints: <ComplaintsTab viewer={viewer} editable={editable} />,
    committee: <CommitteeAuditTab viewer={viewer} editable={editable} />,
  };
  const visibleTabs: AdminTabDefinition[] = allowedTabs.map((tab) => ({
    id: tab.id,
    label: tab.label,
    content: contents[tab.id],
  }));
  return <AdminShell tabs={visibleTabs} />;
}
