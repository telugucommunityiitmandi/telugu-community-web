"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Copy } from "lucide-react";
import {
  createSelfTeamAction,
  joinTeamByCodeAction,
  leaveTeamAction,
  registerForEventAction,
  removeTeamMemberAction,
  setJoinCodeLockedAction,
  submitUtrAction,
  withdrawRegistrationAction,
  withdrawTeamAction,
} from "@/app/actions/events";
import { getMyEventState } from "@/app/actions/event-state";
import { Field, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Notice } from "@/components/ui/Notice";
import { useViewer, signIn } from "@/lib/seams/viewer";
import { isWindowOpen } from "@/lib/time";
import { useNow } from "@/lib/use-now";
import type {
  ActionResult,
  MyEventState,
  PaymentStatus,
  PublicFestivalEvent,
  SkillLevel,
} from "@/lib/types";

const QRCodeSVG = dynamic(
  () => import("qrcode.react").then((module) => module.QRCodeSVG),
  { ssr: false },
);

const paymentLabels: Record<PaymentStatus, string> = {
  not_required: "Registered",
  awaiting_utr: "Awaiting payment",
  pending_verification: "Waiting for verification",
  verified: "Verified",
  rejected: "Rejected",
  refund_pending: "Refund pending",
  refunded: "Refunded",
};

function paymentLink(
  payeeUpiId: string,
  payeeName: string,
  amountInr: number,
  reference: string,
): string {
  return `upi://pay?pa=${encodeURIComponent(payeeUpiId)}&pn=${encodeURIComponent(payeeName)}&am=${encodeURIComponent(String(amountInr))}&cu=${encodeURIComponent("INR")}&tn=${encodeURIComponent(reference)}`;
}

export default function RegisterPanelReal({
  event,
}: {
  event: PublicFestivalEvent;
}) {
  const viewer = useViewer();
  const router = useRouter();
  const now = useNow();
  const [state, setState] = useState<MyEventState | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [skill, setSkill] = useState<SkillLevel | "">("");
  const [playerRole, setPlayerRole] = useState("");
  const [teamName, setTeamName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [utr, setUtr] = useState("");
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const windowOpen = Boolean(
    now
      && event.manualStatus !== "cancelled"
      && event.registration.mode !== "none"
      && event.registration.mode !== "external"
      && isWindowOpen(event.registration, now),
  );
  const mode = event.registration.mode;

  const refreshState = useCallback(async () => {
    try {
      const result = await getMyEventState(event.id);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setState(result.data);
      setError("");
    } catch {
      setError("Unable to load your registration state.");
    }
  }, [event.id]);

  useEffect(() => {
    if (!viewer.id || (viewer.role !== "student" && viewer.role !== "admin")) return;
    let active = true;
    void getMyEventState(event.id)
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          setError(result.message);
          return;
        }
        setState(result.data);
        setError("");
      })
      .catch(() => {
        if (active) setError("Unable to load your registration state.");
      });
    return () => {
      active = false;
    };
  }, [event.id, viewer.id, viewer.role]);

  function perform<T>(
    action: () => Promise<ActionResult<T>>,
    onSuccess?: (data: T) => void,
  ) {
    setError("");
    setMessage("");
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onSuccess?.(result.data);
      await refreshState();
      router.refresh();
    });
  }

  const copy = async (value: string, success: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setMessage(success);
    } catch {
      setMessage("Could not copy. Please copy the value manually.");
    }
  };

  if (viewer.role === "guest") {
    return (
      <button className="btn bp" type="button" onClick={signIn}>
        Sign in to register
      </button>
    );
  }
  if (viewer.role === "advisor") {
    return <Notice tone="info">Advisors can&apos;t register.</Notice>;
  }

  const capacity = state?.seats.capacity;
  const taken = state?.seats.taken ?? 0;
  const full = state?.seats.full ?? false;
  const team = state?.team ?? null;
  const registration = state?.registration ?? null;
  const captain = Boolean(team && team.captainUserId === viewer.id);
  const registeredStatus = registration?.payment
    ? paymentLabels[registration.payment.status]
    : registration
      ? "Registered"
      : null;

  return (
    <div className="space-y-5">
      {capacity !== null && capacity !== undefined && (
        <div>
          <div className="flex justify-between text-sm">
            <span>Capacity</span>
            <span>{full ? "Full" : `${taken} / ${capacity} seats`}</span>
          </div>
          <div
            className="mt-2 h-2 bg-surface"
            role="progressbar"
            aria-label="Registration capacity"
            aria-valuemin={0}
            aria-valuemax={capacity}
            aria-valuenow={Math.min(taken, capacity)}
          >
            <div
              className={`h-full ${full ? "bg-accent" : "bg-gold"}`}
              style={{
                width: `${capacity > 0 ? Math.min(100, (taken / capacity) * 100) : 0}%`,
              }}
            />
          </div>
        </div>
      )}

      {error && <Notice tone="error">{error}</Notice>}
      {message && <Notice tone="success">{message}</Notice>}

      {mode === "self_teams" ? (
        team ? (
          <section className="border border-border bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eb">Your team</p>
                <h3 className="serif mt-1 text-2xl font-semibold">{team.name}</h3>
              </div>
              {captain && team.joinCode && (
                <div className="flex items-center gap-2">
                  <code className="border border-border bg-bg px-3 py-2 text-lg tracking-widest">
                    {team.joinCode}
                  </code>
                  <button
                    className="btn bo min-h-11 px-3"
                    type="button"
                    disabled={pending}
                    onClick={() => void copy(team.joinCode ?? "", "Join code copied.")}
                    aria-label="Copy join code"
                  >
                    <Copy aria-hidden="true" size={16} />
                  </button>
                </div>
              )}
              {captain && team.joinCodeLocked && (
                <p className="text-sm text-muted">Join code locked</p>
              )}
            </div>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {team.members.map((member) => (
                <li
                  className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm"
                  key={member.userId}
                >
                  <span>
                    {member.name} <span className="text-muted">· {member.year}</span>
                  </span>
                  {captain && member.userId !== viewer.id && (
                    <button
                      className="min-h-11 px-3 text-accent underline underline-offset-2"
                      type="button"
                      disabled={pending}
                      onClick={() =>
                        perform(() =>
                          removeTeamMemberAction({
                            eventId: event.id,
                            userId: member.userId,
                          }),
                        )
                      }
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {captain ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  className="btn bo"
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    perform(() =>
                      setJoinCodeLockedAction({
                        eventId: event.id,
                        locked: !team.joinCodeLocked,
                      }),
                    )
                  }
                >
                  {team.joinCodeLocked ? "Unlock code" : "Lock code"}
                </button>
                <button
                  className="btn bo"
                  type="button"
                  disabled={pending || !windowOpen}
                  onClick={() =>
                    perform(() => withdrawTeamAction({ eventId: event.id }))
                  }
                >
                  Withdraw team
                </button>
              </div>
            ) : (
              <button
                className="btn bo mt-4"
                type="button"
                disabled={pending || !windowOpen}
                onClick={() =>
                  perform(() => leaveTeamAction({ eventId: event.id }))
                }
              >
                Leave team
              </button>
            )}
          </section>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            <form
              className="border border-border bg-surface p-5"
              onSubmit={(submitEvent) => {
                submitEvent.preventDefault();
                perform(
                  () => createSelfTeamAction({ eventId: event.id, name: teamName }),
                  () => setTeamName(""),
                );
              }}
            >
              <h3 className="serif text-2xl font-semibold">Create team</h3>
              <div className="mt-4">
                <Field label="Team name">
                  <Input
                    minLength={2}
                    maxLength={40}
                    required
                    value={teamName}
                    onChange={(inputEvent) => setTeamName(inputEvent.target.value)}
                  />
                </Field>
              </div>
              <button
                className="btn bp mt-4"
                type="submit"
                disabled={pending || !windowOpen || full}
              >
                Create team
              </button>
            </form>
            <form
              className="border border-border bg-surface p-5"
              onSubmit={(submitEvent) => {
                submitEvent.preventDefault();
                perform(
                  () =>
                    joinTeamByCodeAction({
                      eventId: event.id,
                      code: joinCode,
                    }),
                  () => setJoinCode(""),
                );
              }}
            >
              <h3 className="serif text-2xl font-semibold">Join with code</h3>
              <div className="mt-4">
                <Field label="6-character join code">
                  <Input
                    className="uppercase tracking-widest"
                    maxLength={6}
                    minLength={6}
                    required
                    value={joinCode}
                    onChange={(inputEvent) =>
                      setJoinCode(inputEvent.target.value.toUpperCase())
                    }
                  />
                </Field>
              </div>
              <button
                className="btn bo mt-4"
                type="submit"
                disabled={pending || !windowOpen || joinCode.length !== 6}
              >
                Join team
              </button>
            </form>
          </div>
        )
      ) : registration ? (
        <div className="border border-border bg-surface p-5">
          <p className="font-semibold">{registeredStatus}</p>
          {registration.teamId === null && windowOpen && (
            <button
              className="btn bo mt-4"
              type="button"
              disabled={pending}
              onClick={() => setWithdrawOpen(true)}
            >
              Withdraw
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {mode === "core_teams" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Skill (optional)">
                <Select
                  value={skill}
                  onChange={(selectEvent) =>
                    setSkill(
                      selectEvent.target.value === ""
                        ? ""
                        : (Number(selectEvent.target.value) as SkillLevel),
                    )
                  }
                >
                  <option value="">Select skill</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                </Select>
              </Field>
              <Field label="Role (optional)">
                <Input
                  maxLength={40}
                  value={playerRole}
                  onChange={(inputEvent) => setPlayerRole(inputEvent.target.value)}
                />
              </Field>
            </div>
          )}
          <button
            className="btn bp"
            type="button"
            disabled={pending || !windowOpen || full || !now}
            onClick={() =>
              perform(() =>
                registerForEventAction({
                  eventId: event.id,
                  ...(mode === "core_teams" && skill !== "" ? { skill } : {}),
                  ...(mode === "core_teams" && playerRole.trim()
                    ? { playerRole: playerRole.trim() }
                    : {}),
                }),
              )
            }
          >
            {full ? "Full" : "Register"}
          </button>
        </div>
      )}

      {state?.payee && (
        <section className="border-t border-border pt-5">
          <p className="eb">Payment</p>
          <p className="mt-2 text-lg font-semibold">₹{state.payee.amountInr}</p>
          <a
            className="btn bp mt-3"
            href={paymentLink(
              state.payee.payeeUpiId,
              state.payee.payeeName,
              state.payee.amountInr,
              state.payee.reference,
            )}
          >
            Pay with UPI
          </a>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              className="btn bo"
              type="button"
              disabled={pending}
              onClick={() => void copy(state.payee?.payeeUpiId ?? "", "UPI ID copied.")}
            >
              <Copy aria-hidden="true" size={16} /> Copy UPI ID
            </button>
            {registration?.payment && (
              <span className="text-sm text-muted">
                {paymentLabels[registration.payment.status]}
              </span>
            )}
          </div>
          <p className="mt-2 break-all text-sm text-muted">{state.payee.payeeUpiId}</p>
          <div className="hidden md:block">
            <QRCodeSVG
              value={paymentLink(
                state.payee.payeeUpiId,
                state.payee.payeeName,
                state.payee.amountInr,
                state.payee.reference,
              )}
              size={192}
              includeMargin
              aria-label="UPI payment QR code"
            />
          </div>
          {registration?.payment?.status === "awaiting_utr" && (
            <form
              className="mt-5 flex flex-wrap items-end gap-3"
              onSubmit={(submitEvent) => {
                submitEvent.preventDefault();
                perform(
                  () => submitUtrAction({ eventId: event.id, utr }),
                  () => setUtr(""),
                );
              }}
            >
              <Field label="12-digit UTR">
                <Input
                  inputMode="numeric"
                  maxLength={12}
                  pattern="[0-9]{12}"
                  required
                  value={utr}
                  onChange={(inputEvent) =>
                    setUtr(inputEvent.target.value.replace(/\D/g, "").slice(0, 12))
                  }
                />
              </Field>
              <button
                className="btn bo"
                type="submit"
                disabled={pending || !/^\d{12}$/.test(utr)}
              >
                Submit UTR
              </button>
            </form>
          )}
        </section>
      )}
      {registration?.payment?.status === "awaiting_utr" && !state?.payee && (
        <Notice tone="warning">
          Payment window expired. Withdraw and register again if seats remain.
        </Notice>
      )}

      <Modal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        ariaLabel="Confirm registration withdrawal"
      >
        <h2 className="serif text-2xl font-semibold">Withdraw registration?</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Your registration will be withdrawn from this event.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            className="btn bo"
            type="button"
            disabled={pending}
            onClick={() => setWithdrawOpen(false)}
          >
            Keep registration
          </button>
          <button
            className="btn bp"
            type="button"
            disabled={pending}
            onClick={() =>
              perform(() => withdrawRegistrationAction({ eventId: event.id }), () =>
                setWithdrawOpen(false),
              )
            }
          >
            Confirm withdrawal
          </button>
        </div>
      </Modal>
    </div>
  );
}
