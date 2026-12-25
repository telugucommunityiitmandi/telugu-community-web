"use client";

import { ArrowUpRight, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { submitAlumniProfile } from "@/lib/demo/actions";
import { useDemoState, useHydrated } from "@/lib/demo/store";
import { useViewer } from "@/lib/demo/viewer";
import { isLinkedInProfileUrl, safeHttpUrl } from "@/lib/safe-url";
import type { AlumniProfile, AlumniTag } from "@/lib/types";

const tagOptions: { value: AlumniTag; label: string }[] = [
  { value: "internships", label: "Internships" },
  { value: "ms_phd", label: "MS/PhD" },
  { value: "consulting", label: "Consulting" },
  { value: "core_bio_tech", label: "Core Bio/Tech" },
  { value: "startups", label: "Startups" },
  { value: "other", label: "Other" },
];

function context(viewer: ReturnType<typeof useViewer>) {
  return { viewer, now: new Date().toISOString() };
}

function AlumniOptInModal({ onClose, onSubmitted }: { onClose: () => void; onSubmitted: () => void }) {
  const viewer = useViewer();
  const dialogRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [batch, setBatch] = useState("");
  const [org, setOrg] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [canHelpWith, setCanHelpWith] = useState<AlumniTag[]>([]);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      onClose();
      return;
    }
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const result = submitAlumniProfile(context(viewer), {
      name,
      batch,
      org,
      linkedinUrl,
      canHelpWith,
      consent,
    });
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onSubmitted();
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="alumni-opt-in-title"
        data-lenis-prevent
        onKeyDown={handleDialogKeyDown}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[var(--bd)] bgp p-6 shadow-2xl sm:p-9"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="eb">Share what you have learned</p>
            <h2 id="alumni-opt-in-title" className="serif mt-2 text-3xl font-semibold">Alumni Opt-In</h2>
          </div>
          <button type="button" onClick={onClose} className="flex size-11 shrink-0 items-center justify-center border border-[var(--bd)]" aria-label="Close alumni opt-in form">
            <X aria-hidden="true" size={19} />
          </button>
        </div>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Name
              <input ref={nameRef} required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 min-h-11 w-full border border-[var(--bd)] bgp px-3 text-base font-normal" />
            </label>
            <label className="block text-sm font-semibold">
              Graduation batch
              <input required inputMode="numeric" pattern="[0-9]{4}" value={batch} onChange={(event) => setBatch(event.target.value)} className="mt-2 min-h-11 w-full border border-[var(--bd)] bgp px-3 text-base font-normal" placeholder="2019" />
            </label>
          </div>
          <label className="block text-sm font-semibold">
            Company or organization
            <input required minLength={2} maxLength={100} value={org} onChange={(event) => setOrg(event.target.value)} className="mt-2 min-h-11 w-full border border-[var(--bd)] bgp px-3 text-base font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            LinkedIn profile (optional)
            <input type="url" value={linkedinUrl} onChange={(event) => setLinkedinUrl(event.target.value)} className="mt-2 min-h-11 w-full border border-[var(--bd)] bgp px-3 text-base font-normal" placeholder="https://www.linkedin.com/in/your-profile" />
          </label>
          <fieldset>
            <legend className="text-sm font-semibold">Can help with</legend>
            <div className="mt-2 grid gap-1 sm:grid-cols-2">
              {tagOptions.map((tag) => (
                <label key={tag.value} className="flex min-h-11 items-center gap-3 px-2 text-sm">
                  <input
                    type="checkbox"
                    checked={canHelpWith.includes(tag.value)}
                    onChange={(event) => setCanHelpWith((current) => event.target.checked
                      ? [...current, tag.value]
                      : current.filter((value) => value !== tag.value))}
                    className="size-5 accent-[var(--ac)]"
                  />
                  {tag.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex min-h-11 items-start gap-3 border border-[var(--bd)] bg-[var(--sf)] p-3 text-sm leading-6">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 size-5 shrink-0 accent-[var(--ac)]" required />
            <span>I agree to show this information publicly after approval by the core team</span>
          </label>
          {error && <p className="text-sm text-[var(--ac)]" role="alert">{error}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" onClick={onClose} className="btn bo min-h-11">Cancel</button>
            <button type="submit" className="btn bp min-h-11 disabled:opacity-50" disabled={!consent}>
              Submit for approval <ArrowUpRight aria-hidden="true" size={17} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AlumniDirectory({ initialProfiles }: { initialProfiles: readonly AlumniProfile[] }) {
  const state = useDemoState();
  const hydrated = useHydrated();
  const [query, setQuery] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [tagFilter, setTagFilter] = useState<AlumniTag | "">("");
  const [modalOpen, setModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (modalOpen) {
      wasOpenRef.current = true;
    } else if (wasOpenRef.current) {
      triggerRef.current?.focus();
      wasOpenRef.current = false;
    }
  }, [modalOpen]);

  const profiles = hydrated
    ? state.alumni.filter((profile) => profile.status === "approved")
    : initialProfiles.filter((profile) => profile.status === "approved");
  const batches = Array.from(new Set(profiles.map((profile) => profile.batch))).sort((a, b) => b.localeCompare(a));
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = profiles.filter((profile) => {
    const matchesText = !normalizedQuery
      || `${profile.name} ${profile.org}`.toLocaleLowerCase().includes(normalizedQuery);
    return matchesText
      && (!batchFilter || profile.batch === batchFilter)
      && (!tagFilter || profile.canHelpWith.includes(tagFilter));
  });

  function handleSubmitted() {
    setModalOpen(false);
    setSuccessMessage("Appears after core-team approval");
  }

  return (
    <>
      <section className="bgp px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="eb">Approved alumni profiles</p>
              <h2 className="serif mt-3 text-3xl font-semibold leading-tight sm:text-4xl">A little guidance can go a long way.</h2>
              <p className="cm mt-3 leading-7">Browse alumni who have opted in to share their experience with the Telugu Community.</p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
              {successMessage && <p className="text-sm font-semibold text-[var(--ac)]" role="status">{successMessage}</p>}
              <button ref={triggerRef} type="button" onClick={() => { setSuccessMessage(""); setModalOpen(true); }} className="btn bp min-h-11">
                Alumni Opt-In <ArrowUpRight aria-hidden="true" size={17} />
              </button>
            </div>
          </div>

          <div className="mb-7 grid gap-3 border border-[var(--bd)] bg-[var(--sf)] p-4 sm:grid-cols-3">
            <label className="text-sm font-semibold">
              Search name or organization
              <input value={query} onChange={(event) => setQuery(event.target.value)} className="mt-2 min-h-11 w-full border border-[var(--bd)] bgp px-3 text-base font-normal" />
            </label>
            <label className="text-sm font-semibold">
              Batch
              <select value={batchFilter} onChange={(event) => setBatchFilter(event.target.value)} className="mt-2 min-h-11 w-full border border-[var(--bd)] bgp px-3 text-base font-normal">
                <option value="">All batches</option>
                {batches.map((batch) => <option key={batch} value={batch}>{batch}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Can help with
              <select value={tagFilter} onChange={(event) => setTagFilter(event.target.value as AlumniTag | "")} className="mt-2 min-h-11 w-full border border-[var(--bd)] bgp px-3 text-base font-normal">
                <option value="">All areas</option>
                {tagOptions.map((tag) => <option key={tag.value} value={tag.value}>{tag.label}</option>)}
              </select>
            </label>
          </div>

          {filtered.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((profile) => {
                const safeLinkedIn = isLinkedInProfileUrl(profile.linkedinUrl)
                  ? safeHttpUrl(profile.linkedinUrl)
                  : null;
                return (
                  <article key={profile.id} className="border border-[var(--bd)] bg-[var(--sf)] p-6 sm:p-7">
                    <p className="eb">Class of {profile.batch}</p>
                    <h3 className="serif mt-3 text-2xl font-semibold">{profile.name}</h3>
                    <p className="cm mt-2 leading-6">{profile.org}</p>
                    <div className="mt-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--mu)]">Can help with</p>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {profile.canHelpWith.map((tag) => (
                          <li key={tag} className="border border-[var(--bd)] bgp px-2.5 py-1.5 text-xs font-medium">
                            {tagOptions.find((option) => option.value === tag)?.label ?? "Other"}
                          </li>
                        ))}
                      </ul>
                    </div>
                    {safeLinkedIn && (
                      <a className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-[var(--ac)] underline underline-offset-4" href={safeLinkedIn} target="_blank" rel="noopener noreferrer nofollow">
                        LinkedIn <ArrowUpRight aria-hidden="true" size={16} />
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="border border-[var(--bd)] bg-[var(--sf)] p-8 text-center text-[var(--mu)]">
              No approved alumni match those filters yet.
            </p>
          )}
        </div>
      </section>
      {modalOpen && <AlumniOptInModal onClose={() => setModalOpen(false)} onSubmitted={handleSubmitted} />}
    </>
  );
}
