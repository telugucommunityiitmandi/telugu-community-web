"use client";

import { ArrowUpRight, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Checkbox, Field, Input, Select } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Notice } from "@/components/ui/Notice";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { site } from "@/config/site";
import { submitAlumniProfile } from "@/lib/demo/actions";
import { useDemoState, useHydrated } from "@/lib/demo/store";
import { isDemo, useViewer } from "@/lib/seams/viewer";
import { toPublicAlumniProfile } from "@/lib/public";
import { isLinkedInProfileUrl, safeHttpUrl } from "@/lib/safe-url";
import type { AlumniTag, PublicAlumniProfile } from "@/lib/types";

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

function AlumniOptInModal({
  onClose,
  onSubmitted,
}: {
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const viewer = useViewer();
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isDemo) return;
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
    <Modal open onClose={onClose} ariaLabel="Alumni Opt-In form">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="eb">Share what you have learned</p>
          <h2 className="serif mt-2 text-3xl font-semibold">Alumni Opt-In</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex size-11 shrink-0 items-center justify-center border border-border-strong"
          aria-label="Close alumni opt-in form"
        >
          <X aria-hidden="true" size={19} />
        </button>
      </div>
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <Input
              ref={nameRef}
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <Field label="Graduation batch">
            <Input
              required
              inputMode="numeric"
              pattern="[0-9]{4}"
              value={batch}
              onChange={(event) => setBatch(event.target.value)}
              placeholder="2019"
            />
          </Field>
        </div>
        <Field label="Company or organization">
          <Input
            required
            minLength={2}
            maxLength={100}
            value={org}
            onChange={(event) => setOrg(event.target.value)}
          />
        </Field>
        <Field label="LinkedIn profile (optional)">
          <Input
            type="url"
            value={linkedinUrl}
            onChange={(event) => setLinkedinUrl(event.target.value)}
            placeholder="https://www.linkedin.com/in/your-profile"
          />
        </Field>
        <fieldset>
          <legend className="text-sm font-semibold">Can help with</legend>
          <div className="mt-2 grid gap-1 sm:grid-cols-2">
            {tagOptions.map((tag) => (
              <label
                key={tag.value}
                className="flex min-h-11 items-center gap-3 px-2 text-sm"
              >
                <Checkbox
                  checked={canHelpWith.includes(tag.value)}
                  onChange={(event) =>
                    setCanHelpWith((current) =>
                      event.target.checked
                        ? [...current, tag.value]
                        : current.filter((value) => value !== tag.value),
                    )
                  }
                />
                {tag.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex min-h-11 items-start gap-3 border border-border bg-surface p-3 text-sm leading-6">
          <Checkbox
            className="mt-1"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            required
          />
          <span>
            I agree to show this information publicly after approval by the core
            team
          </span>
        </label>
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className="btn bo">
            Cancel
          </button>
          <button
            type="submit"
            className="btn bp disabled:opacity-50"
            disabled={!consent}
          >
            Submit for approval <ArrowUpRight aria-hidden="true" size={17} />
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AlumniDirectory({
  initialProfiles,
}: {
  initialProfiles: readonly PublicAlumniProfile[];
}) {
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

  const profiles = isDemo && hydrated
    ? state.alumni
      .filter((profile) => profile.status === "approved")
      .map(toPublicAlumniProfile)
    : initialProfiles;
  const batches = Array.from(
    new Set(profiles.map((profile) => profile.batch)),
  ).sort((a, b) => b.localeCompare(a));
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = profiles.filter((profile) => {
    const matchesText =
      !normalizedQuery ||
      `${profile.name} ${profile.org}`.toLocaleLowerCase().includes(normalizedQuery);
    return (
      matchesText &&
      (!batchFilter || profile.batch === batchFilter) &&
      (!tagFilter || profile.canHelpWith.includes(tagFilter))
    );
  });

  function handleSubmitted() {
    setModalOpen(false);
    setSuccessMessage("Appears after core-team approval");
  }

  return (
    <section className="bg-bg py-4 sm:py-6">
      <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="eb">Approved alumni profiles</p>
          <h2 className="serif mt-3 text-3xl font-semibold leading-tight sm:text-4xl">
            A little guidance can go a long way.
          </h2>
          <p className="cm mt-3 leading-7">
            Browse alumni who have opted in to share their experience with the
            {site.name}.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
          {successMessage && (
            <Notice tone="success">{successMessage}</Notice>
          )}
          {isDemo ? (
            <button
              ref={triggerRef}
              type="button"
              onClick={() => {
                setSuccessMessage("");
                setModalOpen(true);
              }}
              className="btn bp"
            >
              Alumni Opt-In <ArrowUpRight aria-hidden="true" size={17} />
            </button>
          ) : (
            <Notice tone="info">
              Sign-ups are being connected.
              {/* [DEV-PLACEHOLDER] remove in Prompt 5b */}
            </Notice>
          )}
        </div>
      </div>

      <div className="mb-7 grid gap-4 border border-border bg-surface p-4 sm:grid-cols-3">
        <Field label="Search name or organization">
          <Input value={query} onChange={(event) => setQuery(event.target.value)} />
        </Field>
        <Field label="Batch">
          <Select
            value={batchFilter}
            onChange={(event) => setBatchFilter(event.target.value)}
          >
            <option value="">All batches</option>
            {batches.map((batch) => (
              <option key={batch} value={batch}>
                {batch}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Can help with">
          <Select
            value={tagFilter}
            onChange={(event) =>
              setTagFilter(event.target.value as AlumniTag | "")
            }
          >
            <option value="">All areas</option>
            {tagOptions.map((tag) => (
              <option key={tag.value} value={tag.value}>
                {tag.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((profile) => {
            const safeLinkedIn = isLinkedInProfileUrl(profile.linkedinUrl)
              ? safeHttpUrl(profile.linkedinUrl)
              : null;
            return (
              <SurfaceCard
                key={profile.id}
                as="article"
                tone="sand"
                className="flex flex-col"
              >
                <p className="eb">Class of {profile.batch}</p>
                <h3 className="serif mt-3 text-2xl font-semibold">
                  {profile.name}
                </h3>
                <p className="cm mt-2 leading-6">{profile.org}</p>
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                    Can help with
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {profile.canHelpWith.map((tag) => (
                      <li
                        key={tag}
                        className="border border-gold-text bg-gold-soft px-2.5 py-1.5 text-xs font-medium text-gold-text"
                      >
                        {tagOptions.find((option) => option.value === tag)
                          ?.label ?? "Other"}
                      </li>
                    ))}
                  </ul>
                </div>
                {safeLinkedIn && (
                  <a
                    className="mt-auto inline-flex min-h-11 items-center gap-2 pt-5 font-semibold text-accent underline underline-offset-4"
                    href={safeLinkedIn}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                  >
                    LinkedIn <ArrowUpRight aria-hidden="true" size={16} />
                  </a>
                )}
              </SurfaceCard>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No approved alumni match those filters yet." />
      )}
      {isDemo && modalOpen && (
        <AlumniOptInModal
          onClose={() => setModalOpen(false)}
          onSubmitted={handleSubmitted}
        />
      )}
    </section>
  );
}
