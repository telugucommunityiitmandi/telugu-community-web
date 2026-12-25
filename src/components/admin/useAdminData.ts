"use client";

import {
  createElement,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useViewer } from "@/lib/seams/viewer";
import {
  adminRemoveMemberAction,
  adminWithdrawAction,
  addCommitteeMemberAction,
  createEventAction,
  createFestivalAction,
  exportEverythingAction,
  generateTeamsAction,
  getAdminSnapshot,
  moveTeamMemberAction,
  publishTeamsAction,
  recordExportAction,
  reassignCaptainAction,
  removeCommitteeMemberAction,
  reviewAlumniAction,
  saveResultAction,
  setCheckInAction,
  setCommitteeActiveAction,
  setEventDeletedAction,
  setEventStatusAction,
  setFestivalDeletedAction,
  setPaymentAction,
  setRegistrationOverrideAction,
  setVolunteerOverrideAction,
  updateEventAction,
  updateFestivalAction,
  verifyAuditChainAction,
} from "@/app/actions/admin";
import { useAdminFeedback } from "@/components/admin/AdminFeedback";
import type {
  ActionContext,
  ActionResult,
  EventResult,
  Festival,
  FestivalEvent,
  Placement,
  SetManualStatusInput,
  TimeWindow,
} from "@/lib/types";

type AdminSnapshot = Extract<Awaited<ReturnType<typeof getAdminSnapshot>>, { ok: true }>["data"];
export type AdminData = AdminSnapshot;

type WindowInput = {
  eventId?: string;
  festivalId?: string;
  kind: "registration" | "volunteer";
  window: TimeWindow;
};

interface AdminActions {
  createFestival(ctx: ActionContext, festival: Festival): Promise<ActionResult<unknown>>;
  updateFestival(ctx: ActionContext, input: { festivalId: string; changes: Partial<Festival> }): Promise<ActionResult<unknown>>;
  softDeleteFestival(ctx: ActionContext, input: { festivalId: string }): Promise<ActionResult<unknown>>;
  restoreFestival(ctx: ActionContext, input: { festivalId: string }): Promise<ActionResult<unknown>>;
  createEvent(ctx: ActionContext, event: FestivalEvent): Promise<ActionResult<unknown>>;
  updateEvent(ctx: ActionContext, input: { eventId: string; changes: Partial<FestivalEvent> }): Promise<ActionResult<unknown>>;
  softDeleteEvent(ctx: ActionContext, input: { eventId: string }): Promise<ActionResult<unknown>>;
  restoreEvent(ctx: ActionContext, input: { eventId: string }): Promise<ActionResult<unknown>>;
  setWindowOverride(ctx: ActionContext, input: WindowInput): Promise<ActionResult<unknown>>;
  setManualStatus(ctx: ActionContext, input: SetManualStatusInput): Promise<ActionResult<unknown>>;
  adminSetRegistrationFlags(ctx: ActionContext, input: { registrationId: string; operation: "verify" | "reject" | "check_in" | "undo_check_in" }): Promise<ActionResult<unknown>>;
  adminWithdrawRegistration(ctx: ActionContext, input: { registrationId: string }): Promise<ActionResult<unknown>>;
  generateTeams(ctx: ActionContext, input: { eventId: string; teamCount: number; seed: number; confirmRegenerate?: boolean }): Promise<ActionResult<unknown>>;
  moveTeamMember(ctx: ActionContext, input: { eventId: string; userId: string; toTeamId: string }): Promise<ActionResult<unknown>>;
  reassignCaptain(ctx: ActionContext, input: { eventId: string; teamId: string; userId: string }): Promise<ActionResult<unknown>>;
  adminRemoveTeamMember(ctx: ActionContext, input: { eventId: string; teamId: string; userId: string }): Promise<ActionResult<unknown>>;
  publishTeams(ctx: ActionContext, input: { eventId: string; published: boolean }): Promise<ActionResult<unknown>>;
  saveResult(ctx: ActionContext, input: { eventId: string; placements: Placement[]; summary: EventResult["summary"] }): Promise<ActionResult<unknown>>;
  publishResult(ctx: ActionContext, input: { eventId: string; published: boolean }): Promise<ActionResult<unknown>>;
  approveAlumni(ctx: ActionContext, input: { profileId: string }): Promise<ActionResult<unknown>>;
  rejectAlumni(ctx: ActionContext, input: { profileId: string }): Promise<ActionResult<unknown>>;
  addCommitteeMember(ctx: ActionContext, input: { name: string; email: string }): Promise<ActionResult<unknown>>;
  setCommitteeActive(ctx: ActionContext, input: { memberId: string; active: boolean }): Promise<ActionResult<unknown>>;
  removeCommitteeMember(ctx: ActionContext, input: { memberId: string }): Promise<ActionResult<unknown>>;
  recordExport(ctx: ActionContext, input: { label: string; rowCount: number; entityId?: string }): Promise<ActionResult<unknown>>;
  setPayment(input: { registrationId: string; decision: "verify" | "reject" | "reopen" | "refunded" }): Promise<ActionResult<unknown>>;
  verifyAuditChain(): ReturnType<typeof verifyAuditChainAction>;
  exportEverything(): ReturnType<typeof exportEverythingAction>;
}

interface AdminDataValue {
  data: AdminData;
  loading: boolean;
  refresh: () => Promise<void>;
  actions: AdminActions;
}

const AdminDataContext = createContext<AdminDataValue | null>(null);

function failure<T>(message: string): ActionResult<T> {
  return { ok: false, code: "unavailable", message };
}

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const viewer = useViewer();
  const { notify } = useAdminFeedback();
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const authorized = viewer.role === "admin" || viewer.role === "advisor";

  const refresh = useCallback(async () => {
    if (!authorized) return;
    setLoading(true);
    const result = await getAdminSnapshot();
    if (!result.ok) {
      setLoadError(result.message);
      notify({ tone: "error", message: result.message });
      setLoading(false);
      return;
    }
    setLoadError("");
    setSnapshot(result.data);
    setLoading(false);
  }, [authorized, notify]);

  useEffect(() => {
    if (!authorized) return;
    let active = true;
    void getAdminSnapshot().then((result) => {
      if (!active) return;
      if (!result.ok) {
        setLoadError(result.message);
        notify({ tone: "error", message: result.message });
      } else {
        setLoadError("");
        setSnapshot(result.data);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [authorized, notify]);

  const run = useCallback(async (
    operation: () => ActionResult<unknown> | Promise<ActionResult<unknown>>,
  ): Promise<ActionResult<unknown>> => {
    const result = await operation();
    if (!result.ok) {
      notify({ tone: "error", message: result.message });
      return result;
    }
    await refresh();
    return result;
  }, [notify, refresh]);

  const actions = useMemo<AdminActions>(() => ({
    createFestival: (_ctx, festival) => run(() => createFestivalAction(festival)),
    updateFestival: (_ctx, input) => run(() => {
      const existing = snapshot?.festivals.find((item) => item.id === input.festivalId);
      return existing
        ? updateFestivalAction({ id: input.festivalId, festival: { ...existing, ...input.changes } })
        : Promise.resolve(failure<Festival>("The festival was not found."));
    }),
    softDeleteFestival: (_ctx, input) => run(() => setFestivalDeletedAction({ id: input.festivalId, deleted: true })),
    restoreFestival: (_ctx, input) => run(() => setFestivalDeletedAction({ id: input.festivalId, deleted: false })),
    createEvent: (_ctx, event) => run(() => createEventAction(event)),
    updateEvent: (_ctx, input) => run(() => {
      const existing = snapshot?.events.find((item) => item.id === input.eventId);
      return existing
        ? updateEventAction({ id: input.eventId, event: { ...existing, ...input.changes } })
        : Promise.resolve(failure<FestivalEvent>("The event was not found."));
    }),
    softDeleteEvent: (_ctx, input) => run(() => setEventDeletedAction({ id: input.eventId, deleted: true })),
    restoreEvent: (_ctx, input) => run(() => setEventDeletedAction({ id: input.eventId, deleted: false })),
    setWindowOverride: (_ctx, input) => run(() => input.kind === "registration"
      ? setRegistrationOverrideAction({ eventId: input.eventId, override: input.window.override })
      : setVolunteerOverrideAction({ festivalId: input.festivalId, override: input.window.override })),
    setManualStatus: (_ctx, input) => run(() => setEventStatusAction({
      eventId: input.eventId,
      manualStatus: input.status,
      statusNote: input.statusNote?.en.trim() ? input.statusNote : null,
      overrideStartsAt: input.overrideStartsAt,
      overrideEndsAt: input.overrideEndsAt,
    })),
    adminSetRegistrationFlags: (_ctx, input) => run(() => {
      if (input.operation === "verify" || input.operation === "reject") {
        return setPaymentAction({ registrationId: input.registrationId, decision: input.operation });
      }
      return setCheckInAction({ registrationId: input.registrationId, checkedIn: input.operation === "check_in" });
    }),
    adminWithdrawRegistration: (_ctx, input) => run(() => adminWithdrawAction(input)),
    generateTeams: (_ctx, input) => run(() => generateTeamsAction({
      eventId: input.eventId,
      teamCount: input.teamCount,
      seed: input.seed,
      confirmReplace: input.confirmRegenerate,
    })),
    moveTeamMember: (_ctx, input) => run(() => moveTeamMemberAction(input)),
    reassignCaptain: (_ctx, input) => run(() => reassignCaptainAction({ teamId: input.teamId, userId: input.userId })),
    adminRemoveTeamMember: (_ctx, input) => run(() => adminRemoveMemberAction({ teamId: input.teamId, userId: input.userId })),
    publishTeams: (_ctx, input) => run(() => publishTeamsAction(input)),
    saveResult: (_ctx, input) => run(() => {
      const current = snapshot?.results.find((item) => item.eventId === input.eventId);
      return saveResultAction({
        eventId: input.eventId,
        published: current?.published ?? false,
        summary: input.summary?.en.trim() ? input.summary : null,
        placements: input.placements,
      });
    }),
    publishResult: (_ctx, input) => run(() => {
      const current = snapshot?.results.find((item) => item.eventId === input.eventId);
      return saveResultAction({
        eventId: input.eventId,
        published: input.published,
        summary: current?.summary?.en.trim() ? current.summary : null,
        placements: current?.placements ?? [],
      });
    }),
    approveAlumni: (_ctx, input) => run(() => reviewAlumniAction({ id: input.profileId, decision: "approved" })),
    rejectAlumni: (_ctx, input) => run(() => reviewAlumniAction({ id: input.profileId, decision: "rejected" })),
    addCommitteeMember: (_ctx, input) => run(() => addCommitteeMemberAction({ ...input, role: "admin" })),
    setCommitteeActive: (_ctx, input) => run(() => setCommitteeActiveAction({ id: input.memberId, active: input.active })),
    removeCommitteeMember: (_ctx, input) => run(() => removeCommitteeMemberAction({ id: input.memberId })),
    recordExport: (_ctx, input) => run(() => recordExportAction({ label: input.label, rowCount: input.rowCount })),
    setPayment: (input) => run(() => setPaymentAction(input)),
    verifyAuditChain: () => verifyAuditChainAction(),
    exportEverything: async () => {
      const result = await exportEverythingAction();
      if (!result.ok) {
        notify({ tone: "error", message: result.message });
        return result;
      }
      await refresh();
      return result;
    },
  }), [notify, refresh, run, snapshot]);

  const value = useMemo<AdminDataValue | null>(() => snapshot ? ({
    data: snapshot,
    loading,
    refresh,
    actions,
  }) : null, [actions, loading, refresh, snapshot]);

  if (!value) {
    return createElement(
      "section",
      {
        className: "mx-auto w-full max-w-[1440px] px-4 py-8",
        role: loading ? "status" : "alert",
      },
      loading ? "Loading admin data…" : loadError || "Admin data is unavailable.",
    );
  }
  return createElement(AdminDataContext.Provider, { value }, children);
}

export function useAdminData(): AdminDataValue {
  const value = useContext(AdminDataContext);
  if (!value) throw new Error("useAdminData must be used within AdminDataProvider.");
  return value;
}
