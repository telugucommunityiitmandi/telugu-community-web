"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { createTermAction } from "@/app/actions/terms";
import type { Term } from "@/lib/types";

const control = "min-h-[44px] w-full rounded-md border border-border-strong bg-bg px-3";
const empty = { label: "", academicYear: "", kind: "even" as "odd" | "even", startDate: "", endDate: "" };

/** The term containing now, else the next upcoming one, else the latest. */
function defaultTerm(terms: Term[]): Term | undefined {
  const now = Date.now();
  const sorted = [...terms].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  return sorted.find((t) => Date.parse(t.endsAt) >= now) ?? sorted.at(-1);
}

export function TermField({
  terms,
  value,
  onChange,
  onCreated,
  disabled = false,
}: {
  terms: Term[];
  value: string;
  onChange: (termId: string) => void;
  onCreated: () => unknown;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(empty);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const showForm = !disabled && (open || terms.length === 0);

  useEffect(() => {
    const fallback = defaultTerm(terms);
    if (!value && fallback) onChange(fallback.id);
  }, [terms, value, onChange]);

  async function create() {
    setSaving(true);
    setMessage("");
    const result = await createTermAction(draft);
    if (result.ok) {
      await onCreated();
      onChange(result.data.id);
      setDraft(empty);
      setOpen(false);
    } else {
      setMessage(result.message);
    }
    setSaving(false);
  }

  // This sits inside the festival form: Enter must not submit the outer form.
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      void create();
    }
  }

  const set = (patch: Partial<typeof empty>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <div className="space-y-2">
      {terms.length > 0 ? (
        <label className="block text-sm">
          Term
          <select className={control} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
            {terms.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} ({t.academicYear})
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p role="status" className="rounded-md bg-gold-soft p-3 text-sm">
          No academic terms yet. Create a term before creating a festival.
        </p>
      )}

      {terms.length > 0 && !disabled && (
        <button type="button" className="btn bgh" aria-expanded={showForm} onClick={() => setOpen((o) => !o)}>
          {showForm ? "Cancel new term" : "+ New term"}
        </button>
      )}

      {showForm && (
        <div role="group" aria-label="Create term" className="space-y-2 rounded-md border border-border p-3" onKeyDown={onKeyDown}>
          <label className="block text-sm">
            Label
            <input className={control} placeholder="Even Sem 2027" value={draft.label} onChange={(e) => set({ label: e.target.value })} />
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block text-sm">
              Academic year
              <input className={control} placeholder="2026-27" value={draft.academicYear} onChange={(e) => set({ academicYear: e.target.value })} />
            </label>
            <label className="block text-sm">
              Semester
              <select className={control} value={draft.kind} onChange={(e) => set({ kind: e.target.value === "odd" ? "odd" : "even" })}>
                <option value="odd">Odd</option>
                <option value="even">Even</option>
              </select>
            </label>
            <label className="block text-sm">
              Start date
              <input type="date" className={control} value={draft.startDate} onChange={(e) => set({ startDate: e.target.value })} />
            </label>
            <label className="block text-sm">
              End date
              <input type="date" className={control} value={draft.endDate} onChange={(e) => set({ endDate: e.target.value })} />
            </label>
          </div>
          {message && (
            <p role="alert" className="text-sm text-accent">
              {message}
            </p>
          )}
          <button type="button" className="btn bp" disabled={saving} onClick={() => void create()}>
            {saving ? "Creating…" : "Create term"}
          </button>
        </div>
      )}
    </div>
  );
}
