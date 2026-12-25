"use client";

import Link from "next/link";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { siteConfig } from "@/config/site";
import { can } from "@/lib/permissions";
import { useViewer } from "@/lib/seams/viewer";
import { graphemeLength } from "@/lib/grapheme";
import type { ComplaintTarget } from "@/lib/types";
import { submitComplaintAction } from "@/app/actions/complaints";
import {
  checkCaseCodeAction,
  submitAnonymousComplaintAction,
} from "@/app/actions/public";
import JoinCommunityReal from "@/components/community/JoinCommunityReal";
import { TurnstileWidget } from "@/components/ui/TurnstileWidget";

const targets: { value: ComplaintTarget; label: string }[] = [
  { value: "event_or_festival", label: "Event or festival" },
  { value: "volunteers_or_logistics", label: "Volunteers or logistics" },
  { value: "general", label: "General" },
  { value: "core_member", label: "Core member" },
];

function ComplaintRail({
  canConfidential,
  anonymous,
  setAnonymous,
  target,
  setTarget,
  body,
  setBody,
  characterCount,
  complaintError,
  caseCode,
  copied,
  setCopied,
  setComplaintError,
  caseCodeInput,
  setCaseCodeInput,
  checkedStatus,
  checkMessage,
  pending,
  complaintToken,
  setComplaintToken,
  complaintResetKey,
  complaintVerificationOpen,
  setComplaintVerificationOpen,
  caseToken,
  setCaseToken,
  caseResetKey,
  caseVerificationOpen,
  setCaseVerificationOpen,
  onComplaintSubmit,
  onCaseCodeCheck,
}: {
  canConfidential: boolean;
  anonymous: boolean;
  setAnonymous: (value: boolean) => void;
  target: ComplaintTarget;
  setTarget: (value: ComplaintTarget) => void;
  body: string;
  setBody: (value: string) => void;
  characterCount: number;
  complaintError: string;
  caseCode: string | null;
  copied: boolean;
  setCopied: (value: boolean) => void;
  setComplaintError: (value: string) => void;
  caseCodeInput: string;
  setCaseCodeInput: (value: string) => void;
  checkedStatus: string | null;
  checkMessage: string;
  pending: boolean;
  complaintToken: string | null;
  setComplaintToken: (token: string | null) => void;
  complaintResetKey: number;
  complaintVerificationOpen: boolean;
  setComplaintVerificationOpen: (open: boolean) => void;
  caseToken: string | null;
  setCaseToken: (token: string | null) => void;
  caseResetKey: number;
  caseVerificationOpen: boolean;
  setCaseVerificationOpen: (open: boolean) => void;
  onComplaintSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCaseCodeCheck: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <aside
      id="feedback"
      aria-labelledby="feedback-heading"
      className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start"
    >
      <SurfaceCard className="p-5 sm:p-6">
        <p className="eb">A confidential channel</p>
        <h2
          id="feedback-heading"
          className="serif mt-3 text-3xl font-semibold leading-tight"
        >
          Help us make this community better.
        </h2>
        <p className="cm mt-4 text-sm leading-6">
          Share a concern with the right people. Complaint text is never emailed
          or sent to WhatsApp.
        </p>
        {canConfidential ? (
          <p className="cm mt-3 text-sm leading-6">
            Confidential complaints are visible to the core team admins.
          </p>
        ) : (
          <p className="cm mt-3 text-sm leading-6">
            Guests can submit anonymously. Sign in as a student for confidential
            complaints.
          </p>
        )}

        {caseCode ? (
          <div
            className="mt-5 border-l-4 border-gold-text bg-gold-soft p-4 sm:p-5"
            role="status"
          >
            <p className="eb">Complaint received</p>
            <h3 className="serif mt-2 text-xl font-semibold">
              Save this one-time case code
            </h3>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <code className="min-w-0 max-w-full break-all border border-border bg-bg px-3 py-3 text-base font-semibold tracking-[0.12em]">
                {caseCode}
              </code>
              <button
                className="btn bo min-h-11 px-4 py-2"
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(caseCode);
                    setCopied(true);
                    setComplaintError("");
                  } catch {
                    setComplaintError(
                      "The case code could not be copied. Please copy it manually.",
                    );
                  }
                }}
              >
                {copied ? (
                  <Check aria-hidden="true" size={17} />
                ) : (
                  <Copy aria-hidden="true" size={17} />
                )}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="mt-4 text-sm font-semibold text-accent">
              This code cannot be shown again. Keep it somewhere safe.
            </p>
            {complaintError && (
              <p className="mt-2 text-sm text-accent" role="alert">
                {complaintError}
              </p>
            )}
          </div>
        ) : (
          <form className="mt-5 space-y-4" onSubmit={onComplaintSubmit}>
            <div className="space-y-2 border-b border-border pb-4">
              <p className="text-sm font-semibold">Complaint channel</p>
              {canConfidential ? (
                <p className="text-sm leading-6 text-muted">
                  <strong className="text-text">Confidential</strong> · Visible
                  to the core team admins
                </p>
              ) : (
                <p className="text-sm text-muted">Anonymous submissions only</p>
              )}
              <label className="flex min-h-11 items-center gap-3 font-medium">
                <Checkbox
                  checked={anonymous}
                  disabled={!canConfidential}
                  onChange={(event) => {
                    setAnonymous(event.target.checked);
                    setComplaintVerificationOpen(event.target.checked);
                  }}
                />
                <span>Submit anonymously</span>
              </label>
            </div>

            {anonymous && (
              <div className="space-y-3">
                <Notice tone="info">
                  <p>
                    Our database stores no user ID, session or IP with this
                    complaint · date only. Cloudflare&apos;s verification check
                    sees your connection, and our hosting provider may keep
                    standard server logs that we don&apos;t control.
                  </p>
                </Notice>
                {complaintVerificationOpen ? (
                  <TurnstileWidget
                    action="anonymous_complaint"
                    onToken={setComplaintToken}
                    resetKey={complaintResetKey}
                  />
                ) : (
                  <button
                    className="btn bo"
                    type="button"
                    onClick={() => setComplaintVerificationOpen(true)}
                  >
                    Start verification
                  </button>
                )}
              </div>
            )}

            <Field label="Who is this about?">
              <Select
                value={target}
                onChange={(event) =>
                  setTarget(event.target.value as ComplaintTarget)
                }
              >
                {targets.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>

            {target === "core_member" && (
              <Notice tone="warning">
                Routed directly to the Faculty Advisor (hidden from student core
                admins)
              </Notice>
            )}

            <Field
              label="What would you like us to know?"
              htmlFor="complaint-body"
            >
              <Textarea
                id="complaint-body"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={5}
                className="resize-y leading-7"
                aria-describedby="complaint-counter complaint-note"
                required
              />
            </Field>
            <div className="space-y-1 text-sm">
              <p
                id="complaint-counter"
                aria-live="polite"
                className={
                  characterCount < 20 || characterCount > 3000
                    ? "text-accent"
                    : "text-muted"
                }
              >
                {characterCount} / 3000 grapheme clusters (minimum 20)
              </p>
              <p id="complaint-note" className="cm leading-5">
                Complaint text is never emailed or sent to WhatsApp.
              </p>
            </div>

            {complaintError && (
              <Notice tone="error">{complaintError}</Notice>
            )}
            <button
              className="btn bp w-full disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              type="submit"
              disabled={
                (anonymous && !complaintToken)
                || pending
                || characterCount < 20
                || characterCount > 3000
              }
            >
              Send complaint <ArrowUpRight aria-hidden="true" size={17} />
            </button>
          </form>
        )}

        <form
          className="mt-6 border-t border-border pt-5"
          onSubmit={onCaseCodeCheck}
        >
          <Field label="Check a case code" htmlFor="case-code">
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <Input
                id="case-code"
                value={caseCodeInput}
                onChange={(event) => setCaseCodeInput(event.target.value)}
                autoComplete="off"
                placeholder="Enter your one-time code"
                required
              />
              <button className="btn bo px-4 py-2" type="submit" disabled={!caseToken || pending}>
                Check status
              </button>
            </div>
          </Field>
          {caseVerificationOpen ? (
            <TurnstileWidget
              action="case_code"
              onToken={setCaseToken}
              resetKey={caseResetKey}
            />
          ) : (
            <button
              className="btn bo mt-3"
              type="button"
              onClick={() => setCaseVerificationOpen(true)}
            >
              Start verification
            </button>
          )}
          {checkedStatus && (
            <p
              className="mt-3 font-semibold uppercase text-accent"
              role="status"
            >
              {checkedStatus}
            </p>
          )}
          {checkMessage && (
            <p className="mt-3 text-sm text-muted" role="status">
              {checkMessage}
            </p>
          )}
        </form>
      </SurfaceCard>
    </aside>
  );
}

export default function CommunityExperience({
  initialMemberCount,
}: {
  initialMemberCount: number;
}) {
  const viewer = useViewer();
  const [anonymous, setAnonymous] = useState(false);
  const [target, setTarget] = useState<ComplaintTarget>("general");
  const [body, setBody] = useState("");
  const [complaintError, setComplaintError] = useState("");
  const [caseCode, setCaseCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [caseCodeInput, setCaseCodeInput] = useState("");
  const [checkedStatus, setCheckedStatus] = useState<string | null>(null);
  const [checkMessage, setCheckMessage] = useState("");
  const [complaintPending, startComplaintTransition] = useTransition();
  const [complaintToken, setComplaintToken] = useState<string | null>(null);
  const [complaintResetKey, setComplaintResetKey] = useState(0);
  const [complaintVerificationOpen, setComplaintVerificationOpen] = useState(false);
  const [caseToken, setCaseToken] = useState<string | null>(null);
  const [caseResetKey, setCaseResetKey] = useState(0);
  const [caseVerificationOpen, setCaseVerificationOpen] = useState(false);
  const canConfidential = can(viewer, "confidential_complaint");
  const isAnonymous = anonymous || !canConfidential;
  const characterCount = graphemeLength(body.trim());
  const memberCount = initialMemberCount;

  async function handleComplaintSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setComplaintError("");
    setCaseCode(null);
    startComplaintTransition(async () => {
      try {
        const result = isAnonymous
          ? complaintToken
            ? await submitAnonymousComplaintAction({
                target,
                body,
                turnstileToken: complaintToken,
              })
            : null
          : await submitComplaintAction({ target, body });
        if (!result) return;
        if (!result.ok) {
          setComplaintError(result.message);
          return;
        }
        setCaseCode(result.data.caseCode);
        setCopied(false);
        setBody("");
      } finally {
        if (isAnonymous) {
          setComplaintToken(null);
          setComplaintResetKey((key) => key + 1);
        }
      }
    });
  }

  async function handleCaseCodeCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckedStatus(null);
    setCheckMessage("");
    if (!caseToken) return;
    try {
      const result = await checkCaseCodeAction({
        code: caseCodeInput,
        turnstileToken: caseToken,
      });
      if (!result.ok) {
        setCheckMessage(result.message);
        return;
      }
      setCheckedStatus(result.data.status);
    } finally {
      setCaseToken(null);
      setCaseResetKey((key) => key + 1);
    }
  }

  return (
    <section className="bg-bg px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-8">
          <div className="grid gap-4 md:grid-cols-2">
            <SurfaceCard
              tone="inverse"
              className="flex min-h-72 flex-col p-6 sm:p-8"
            >
              <p className="eb-inverse">A warm start at IIT Mandi</p>
              <h2 className="serif mt-4 text-3xl font-semibold leading-tight">
                New campus, new chapter. Find your footing together.
              </h2>
              <p className="mt-4 leading-7 text-on-inverse/80">
                Practical notes for students and parents arriving from
                Telangana and Andhra Pradesh.
              </p>
              <Link className="btn bi mt-auto w-fit" href="/community/freshers-guide">
                Freshers&apos; Guide{" "}
                <ArrowUpRight aria-hidden="true" size={17} />
              </Link>
            </SurfaceCard>

            {siteConfig.features.alumniDirectory && (
              <SurfaceCard
                as="article"
                tone="sand"
                className="flex min-h-72 flex-col p-6 sm:p-8"
              >
                <p className="eb">Across batches</p>
                <h2 className="serif mt-4 text-3xl font-semibold leading-tight">
                  Experience travels forward.
                </h2>
                <p className="cm mt-4 leading-7">
                  Find approved alumni who are open to sharing guidance on
                  studies, careers, and what comes next.
                </p>
                <Link
                  className="btn bo mt-auto w-fit"
                  href="/community/alumni"
                >
                  Explore the Alumni Directory{" "}
                  <ArrowUpRight aria-hidden="true" size={17} />
                </Link>
              </SurfaceCard>
            )}

            <SurfaceCard
              as="article"
              className="flex min-h-72 flex-col p-6 sm:p-8"
            >
              <p className="eb">Stay connected</p>
              <h2 className="serif mt-4 text-3xl font-semibold leading-tight">
                A community shaped by all of us.
              </h2>
              <p className="cm mt-4 leading-7">
                <strong className="text-text">{memberCount}</strong>{" "}
                {memberCount === 1 ? "student has" : "students have"} joined
                the community.
              </p>
              {viewer.role === "student" || viewer.role === "admin" ? (
                <JoinCommunityReal />
              ) : (
                <p className="mt-auto min-h-11 pt-3 font-semibold text-accent">
                  Sign in to join
                </p>
              )}
            </SurfaceCard>
          </div>
        </div>

        <div className="lg:col-span-4">
          <ComplaintRail
            canConfidential={canConfidential}
            anonymous={isAnonymous}
            setAnonymous={setAnonymous}
            target={target}
            setTarget={setTarget}
            body={body}
            setBody={setBody}
            characterCount={characterCount}
            complaintError={complaintError}
            caseCode={caseCode}
            copied={copied}
            setCopied={setCopied}
            setComplaintError={setComplaintError}
            caseCodeInput={caseCodeInput}
            setCaseCodeInput={setCaseCodeInput}
            checkedStatus={checkedStatus}
            checkMessage={checkMessage}
            pending={complaintPending}
            complaintToken={complaintToken}
            setComplaintToken={setComplaintToken}
            complaintResetKey={complaintResetKey}
            complaintVerificationOpen={complaintVerificationOpen}
            setComplaintVerificationOpen={setComplaintVerificationOpen}
            caseToken={caseToken}
            setCaseToken={setCaseToken}
            caseResetKey={caseResetKey}
            caseVerificationOpen={caseVerificationOpen}
            setCaseVerificationOpen={setCaseVerificationOpen}
            onComplaintSubmit={handleComplaintSubmit}
            onCaseCodeCheck={handleCaseCodeCheck}
          />
        </div>
      </div>
    </section>
  );
}
