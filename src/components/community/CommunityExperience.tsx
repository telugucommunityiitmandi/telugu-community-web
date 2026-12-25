"use client";

import Link from "next/link";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { useState, type FormEvent } from "react";
import { siteConfig } from "@/config/site";
import { useDemoState, useHydrated } from "@/lib/demo/store";
import {
  checkComplaintCaseCode,
  joinCommunity,
  leaveCommunity,
  submitComplaint,
} from "@/lib/demo/actions";
import { can } from "@/lib/demo/permissions";
import { useViewer } from "@/lib/demo/viewer";
import { graphemeLength } from "@/lib/grapheme";
import type { ComplaintTarget } from "@/lib/types";
import Muggu from "@/components/ui/Muggu";

const targets: { value: ComplaintTarget; label: string }[] = [
  { value: "event_or_festival", label: "Event or festival" },
  { value: "volunteers_or_logistics", label: "Volunteers or logistics" },
  { value: "general", label: "General" },
  { value: "core_member", label: "Core member" },
];

function actionContext(viewer: ReturnType<typeof useViewer>) {
  return { viewer, now: new Date().toISOString() };
}

function TurnstilePlaceholder() {
  return (
    <div
      aria-label="Verification placeholder"
      className="flex min-h-16 items-center gap-3 border border-dashed border-[var(--bd)] bg-[var(--sf)] px-4 py-3 text-sm text-[var(--mu)]"
    >
      <span aria-hidden="true" className="flex size-6 items-center justify-center border border-[var(--gd)] text-[var(--ac)]">
        ✓
      </span>
      Verification (Cloudflare Turnstile) — placeholder
    </div>
  );
}

export default function CommunityExperience({
  initialMemberCount,
}: {
  initialMemberCount: number;
}) {
  const state = useDemoState();
  const hydrated = useHydrated();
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
  const [communityMessage, setCommunityMessage] = useState("");
  const canConfidential = can(viewer, "confidential_complaint");
  const isAnonymous = anonymous || !canConfidential;
  const characterCount = graphemeLength(body.trim());
  const memberCount = hydrated
    ? state.communityMembers.filter((member) => member.leftAt === null).length
    : initialMemberCount;
  const isMember = Boolean(
    viewer.id && state.communityMembers.some(
      (member) => member.userId === viewer.id && member.leftAt === null,
    ),
  );

  async function handleComplaintSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setComplaintError("");
    setCaseCode(null);
    const result = await submitComplaint(actionContext(viewer), {
      channel: isAnonymous ? "anonymous" : "confidential",
      target,
      body,
    });
    if (!result.ok) {
      setComplaintError(result.message);
      return;
    }
    setCaseCode(result.data.caseCode);
    setCopied(false);
    setBody("");
  }

  async function handleCaseCodeCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckedStatus(null);
    setCheckMessage("");
    const result = await checkComplaintCaseCode(actionContext(viewer), {
      caseCode: caseCodeInput,
    });
    if (!result.ok) {
      setCheckMessage(result.message);
      return;
    }
    if (result.data === null) {
      setCheckMessage("No matching case code.");
      return;
    }
    setCheckedStatus(result.data);
  }

  function toggleMembership() {
    setCommunityMessage("");
    const result = isMember
      ? leaveCommunity(actionContext(viewer))
      : joinCommunity(actionContext(viewer));
    setCommunityMessage(result.ok ? (isMember ? "You have left the community." : "You have joined the community.") : result.message);
  }

  return (
    <>
      <section className="bgp px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className={`grid gap-5 ${siteConfig.features.alumniDirectory ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            <article className="relative flex min-h-80 flex-col overflow-hidden border border-[var(--bd)] bg-[var(--ac)] p-7 text-[#FAF6F0] sm:p-9">
              <Muggu className="sp pointer-events-none absolute -right-20 -top-20 w-64 text-[#D98A1F]/40" />
              <p className="eb relative z-10 text-[#F0C27B]">A warm start at IIT Mandi</p>
              <h2 className="serif relative z-10 mt-4 text-3xl font-semibold leading-tight">
                New campus, new chapter. Find your footing together.
              </h2>
              <p className="relative z-10 mt-4 leading-7 text-white/80">
                Practical notes for students and parents arriving from Telangana and Andhra Pradesh.
              </p>
              <Link className="btn mt-auto w-fit border-[#FAF6F0] text-[#FAF6F0]" href="/community/freshers-guide">
                Freshers&apos; Guide <ArrowUpRight aria-hidden="true" size={17} />
              </Link>
            </article>

            {siteConfig.features.alumniDirectory && (
              <article className="flex min-h-80 flex-col border border-[var(--bd)] bg-[var(--sf)] p-7 sm:p-9">
                <p className="eb">Across batches</p>
                <h2 className="serif mt-4 text-3xl font-semibold leading-tight">
                  Experience travels forward.
                </h2>
                <p className="cm mt-4 leading-7">
                  Find approved alumni who are open to sharing guidance on studies, careers, and what comes next.
                </p>
                <Link className="btn bo mt-auto w-fit" href="/community/alumni">
                  Explore the Alumni Directory <ArrowUpRight aria-hidden="true" size={17} />
                </Link>
              </article>
            )}

            <article className="flex min-h-80 flex-col border border-[var(--bd)] bgp p-7 sm:p-9">
              <p className="eb"><span className="te mr-2 leading-[1.6] tracking-normal">మన కుటుంబం</span> • Stay connected</p>
              <h2 className="serif mt-4 text-3xl font-semibold leading-tight">
                A community shaped by all of us.
              </h2>
              <p className="cm mt-4 leading-7">
                <strong className="text-[var(--tx)]">{memberCount}</strong> {memberCount === 1 ? "student has" : "students have"} joined the community.
              </p>
              {viewer.role === "student" || viewer.role === "admin" ? (
                <button className="btn bp mt-auto w-fit" type="button" onClick={toggleMembership}>
                  {isMember ? "Leave Community" : "Join Community"}
                </button>
              ) : (
                <p className="mt-auto min-h-11 pt-3 font-semibold text-[var(--ac)]">
                  Sign in to join
                </p>
              )}
              {communityMessage && <p className="mt-3 text-sm text-[var(--mu)]" role="status">{communityMessage}</p>}
            </article>
          </div>
        </div>
      </section>

      <section
        id="feedback"
        className="bgs scroll-mt-24 border-y border-[var(--bd)] px-5 py-16 sm:px-8 sm:py-24 lg:px-12"
      >
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
          <div>
            <p className="eb"><span className="te mr-2 leading-[1.6] tracking-normal">మన మాట</span> • A confidential channel</p>
            <h2 className="serif mt-4 text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
              Help us make this community better.
            </h2>
            <p className="cm mt-5 leading-7">
              Share a concern with the right people. Complaint text is never emailed or sent to WhatsApp.
            </p>
            <p className="cm mt-4 text-sm leading-6">
              {canConfidential
                ? "Confidential complaints are visible to the core team admins."
                : "Guests can submit anonymously. Sign in as a student for confidential complaints."}
            </p>
          </div>

          <div className="border border-[var(--bd)] bgp p-6 sm:p-9">
            {caseCode ? (
              <div className="border-l-4 border-[var(--gd)] bg-[var(--sf)] p-5 sm:p-7" role="status">
                <p className="eb">Complaint received</p>
                <h3 className="serif mt-2 text-2xl font-semibold">Save this one-time case code</h3>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <code className="border border-[var(--bd)] bgp px-4 py-3 text-lg font-semibold tracking-[0.12em]">{caseCode}</code>
                  <button
                    className="btn bo min-h-11 px-4 py-2"
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(caseCode);
                        setCopied(true);
                        setComplaintError("");
                      } catch {
                        setComplaintError("The case code could not be copied. Please copy it manually.");
                      }
                    }}
                  >
                    {copied ? <Check aria-hidden="true" size={17} /> : <Copy aria-hidden="true" size={17} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <p className="mt-4 text-sm font-semibold text-[var(--ac)]">
                  This code cannot be shown again. Keep it somewhere safe.
                </p>
                {complaintError && <p className="mt-2 text-sm text-[var(--ac)]" role="alert">{complaintError}</p>}
              </div>
            ) : (
              <form className="space-y-5" onSubmit={handleComplaintSubmit}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--bd)] pb-4">
                  <span className="font-semibold">Complaint channel</span>
                  {canConfidential ? (
                    <span className="text-sm text-[var(--mu)]"><strong className="text-[var(--tx)]">Confidential</strong> · Visible to the core team admins</span>
                  ) : (
                    <span className="text-sm text-[var(--mu)]">Anonymous submissions only</span>
                  )}
                </div>
                <label className="flex min-h-11 items-center gap-3 font-medium">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    disabled={!canConfidential}
                    onChange={(event) => setAnonymous(event.target.checked)}
                    className="size-5 accent-[var(--ac)]"
                  />
                  <span>Anonymous</span>
                </label>

                {isAnonymous && (
                  <div className="space-y-3">
                    <p className="text-sm leading-6">Our database stores no user ID, session or IP with this complaint · date only.</p>
                    <p className="cm text-xs leading-5">Our hosting provider may keep standard server logs that we don&apos;t control.</p>
                    <TurnstilePlaceholder />
                  </div>
                )}

                <label className="block text-sm font-semibold">
                  Who is this about?
                  <select
                    className="mt-2 min-h-11 w-full border border-[var(--bd)] bgp px-3 text-base font-normal"
                    value={target}
                    onChange={(event) => setTarget(event.target.value as ComplaintTarget)}
                  >
                    {targets.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                {target === "core_member" && (
                  <p className="border-l-4 border-[var(--ac)] bg-[var(--sf)] px-4 py-3 text-sm leading-6">
                    Routed directly to the Faculty Advisor (hidden from student core admins)
                  </p>
                )}

                <label className="block text-sm font-semibold" htmlFor="complaint-body">
                  What would you like us to know?
                  <textarea
                    id="complaint-body"
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    rows={6}
                    className="mt-2 block w-full resize-y border border-[var(--bd)] bgp px-3 py-3 text-base font-normal leading-7 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gd)]"
                    aria-describedby="complaint-counter complaint-note"
                    required
                  />
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <p id="complaint-counter" aria-live="polite" className={characterCount < 20 || characterCount > 3000 ? "text-[var(--ac)]" : "text-[var(--mu)]"}>
                    {characterCount} / 3000 grapheme clusters (minimum 20)
                  </p>
                  <p id="complaint-note" className="cm">Complaint text is never emailed or sent to WhatsApp.</p>
                </div>

                {complaintError && <p className="text-sm text-[var(--ac)]" role="alert">{complaintError}</p>}
                <button className="btn bp min-h-11 disabled:cursor-not-allowed disabled:opacity-50" type="submit" disabled={characterCount < 20 || characterCount > 3000}>
                  Send complaint <ArrowUpRight aria-hidden="true" size={17} />
                </button>
              </form>
            )}

            <form className="mt-8 border-t border-[var(--bd)] pt-6" onSubmit={handleCaseCodeCheck}>
              <label className="block text-sm font-semibold" htmlFor="case-code">
                Check a case code
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="case-code"
                    value={caseCodeInput}
                    onChange={(event) => setCaseCodeInput(event.target.value)}
                    autoComplete="off"
                    className="min-h-11 min-w-0 flex-1 border border-[var(--bd)] bgp px-3 text-base font-normal"
                    placeholder="Enter your one-time code"
                    required
                  />
                  <button className="btn bo min-h-11 px-4 py-2" type="submit">Check status</button>
                </div>
              </label>
              {checkedStatus && <p className="mt-3 font-semibold uppercase text-[var(--ac)]" role="status">{checkedStatus}</p>}
              {checkMessage && <p className="mt-3 text-sm text-[var(--mu)]" role="status">{checkMessage}</p>}
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
