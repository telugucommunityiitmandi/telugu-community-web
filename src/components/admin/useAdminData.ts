"use client";

import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  createContext,
  createElement,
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
  updateEvent,
  updateFestival,
} from "@/lib/demo/actions";
import { getDemoSnapshot, useDemoState, useHydrated } from "@/lib/demo/store";
import { isDemoMode } from "@/lib/demo-mode";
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
  AcademicYear,
  ComplaintStatus,
  EventResult,
  Festival,
  FestivalEvent,
  Placement,
  Registration,
  SetManualStatusInput,
  TimeWindow,
} from "@/lib/types";
import type { DemoState } from "@/lib/types";

export type AdminData = Pick<
  DemoState,
  | "terms"
  | "festivals"
  | "events"
  | "registrations"
  | "teamSets"
  | "results"
  | "volunteers"
  | "communityMembers"
  | "alumni"
  | "complaints"
  | "committee"
  | "audit"
>;
type AdminSnapshot = Extract<Awaited<ReturnType<typeof getAdminSnapshot>>, { ok: true }>["data"];

type WindowInput = {
  eventId?: string;
  festivalId?: string;
  kind: "registration" | "volunteer";
  window: TimeWindow;
};

interface AdminActions {
  createFestival(ctx: ActionContext, input: Festival): Promise<ActionResult<unknown>>;
  updateFestival(ctx: ActionContext, input: { festivalId: string; changes: Partial<Festival> }): Promise<ActionResult<unknown>>;
  softDeleteFestival(ctx: ActionContext, input: { festivalId: string }): Promise<ActionResult<unknown>>;
  restoreFestival(ctx: ActionContext, input: { festivalId: string }): Promise<ActionResult<unknown>>;
  createEvent(ctx: ActionContext, input: FestivalEvent): Promise<ActionResult<unknown>>;
  updateEvent(ctx: ActionContext, input: { eventId: string; changes: Partial<FestivalEvent> }): Promise<ActionResult<unknown>>;
  softDeleteEvent(ctx: ActionContext, input: { eventId: string }): Promise<ActionResult<unknown>>;
  restoreEvent(ctx: ActionContext, input: { eventId: string }): Promise<ActionResult<unknown>>;
  setWindowOverride(ctx: ActionContext, input: WindowInput): Promise<ActionResult<unknown>>;
  setManualStatus(ctx: ActionContext, input: SetManualStatusInput): Promise<ActionResult<unknown>>;
  adminSetRegistrationFlags(ctx: ActionContext, input: { registrationId: string; operation: "verify" | "reject" | "check_in" | "undo_check_in" }): Promise<ActionResult<unknown>>;
  adminWithdrawRegistration(ctx: ActionContext, input: { registrationId: string }): Promise<ActionResult<unknown>>;
  adminUpdateRegistration(ctx: ActionContext, input: { registrationId: string; userName: string; userEmail: string; year: AcademicYear }): Promise<ActionResult<unknown>>;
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
  setComplaintStatus(ctx: ActionContext, input: { complaintId: string; status: ComplaintStatus }): Promise<ActionResult<unknown>>;
  markComplaintRead(ctx: ActionContext, input: { complaintId: string }): Promise<ActionResult<unknown>>;
  escalateComplaint(ctx: ActionContext, input: { complaintId: string }): Promise<ActionResult<unknown>>;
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
  const demoState = useDemoState();
  const demoHydrated = useHydrated();
  const { notify } = useAdminFeedback();
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [loading, setLoading] = useState(!isDemoMode);
  const [loadError, setLoadError] = useState("");
  const authorized = viewer.role === "admin" || viewer.role === "advisor";

  const refresh = useCallback(async () => {
    if (isDemoMode || !authorized) return;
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
    if (!authorized || isDemoMode) return;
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
    return () => {
      active = false;
    };
  }, [authorized, notify]);

  const run = useCallback(async (
    operation: () => ActionResult<unknown> | Promise<ActionResult<unknown>>,
  ): Promise<ActionResult<unknown>> => {
    const result = await operation();
    if (!result.ok) {
      notify({ tone: "error", message: result.message });
      return result;
    }
    if (!isDemoMode) await refresh();
    return result;
  }, [notify, refresh]);

  const actions = useMemo<AdminActions>(() => ({
    createFestival: (ctx, festival) => run(() => isDemoMode
      ? createFestival(ctx, festival)
      : createFestivalAction(festival)),
    updateFestival: (ctx, input) => run(() => {
      if (isDemoMode) return updateFestival(ctx, input);
      const existing = snapshot?.festivals.find((item) => item.id === input.festivalId);
      return existing
        ? updateFestivalAction({ id: input.festivalId, festival: { ...existing, ...input.changes } })
        : Promise.resolve(failure<Festival>("The festival was not found."));
    }),
    softDeleteFestival: (ctx, input) => run(() => isDemoMode
      ? softDeleteFestival(ctx, input)
      : setFestivalDeletedAction({ id: input.festivalId, deleted: true })),
    restoreFestival: (ctx, input) => run(() => isDemoMode
      ? restoreFestival(ctx, input)
      : setFestivalDeletedAction({ id: input.festivalId, deleted: false })),
    createEvent: (ctx, event) => run(() => isDemoMode
      ? createEvent(ctx, event)
      : createEventAction(event)),
    updateEvent: (ctx, input) => run(() => {
      if (isDemoMode) return updateEvent(ctx, input);
      const existing = snapshot?.events.find((item) => item.id === input.eventId);
      return existing
        ? updateEventAction({ id: input.eventId, event: { ...existing, ...input.changes } })
        : Promise.resolve(failure<FestivalEvent>("The event was not found."));
    }),
    softDeleteEvent: (ctx, input) => run(() => isDemoMode
      ? softDeleteEvent(ctx, input)
      : setEventDeletedAction({ id: input.eventId, deleted: true })),
    restoreEvent: (ctx, input) => run(() => isDemoMode
      ? restoreEvent(ctx, input)
      : setEventDeletedAction({ id: input.eventId, deleted: false })),
    setWindowOverride: (ctx, input) => run(() => {
      if (isDemoMode) return setWindowOverride(ctx, input);
      return input.kind === "registration"
        ? setRegistrationOverrideAction({ eventId: input.eventId, override: input.window.override })
        : setVolunteerOverrideAction({ festivalId: input.festivalId, override: input.window.override });
    }),
    setManualStatus: (ctx, input) => run(() => isDemoMode
      ? setManualStatus(ctx, input)
      : setEventStatusAction({
        eventId: input.eventId,
        manualStatus: input.status,
        statusNote: input.statusNote?.en.trim() ? input.statusNote : null,
        overrideStartsAt: input.overrideStartsAt,
        overrideEndsAt: input.overrideEndsAt,
      })),
    adminSetRegistrationFlags: (ctx, input) => run(() => {
      if (isDemoMode) return adminSetRegistrationFlags(ctx, input);
      if (input.operation === "verify" || input.operation === "reject") {
        return setPaymentAction({ registrationId: input.registrationId, decision: input.operation });
      }
      return setCheckInAction({ registrationId: input.registrationId, checkedIn: input.operation === "check_in" });
    }),
    adminWithdrawRegistration: (ctx, input) => run(() => isDemoMode
      ? adminWithdrawRegistration(ctx, input)
      : adminWithdrawAction(input)),
    adminUpdateRegistration: (ctx, input) => run(() => isDemoMode
      ? adminUpdateRegistration(ctx, input)
      : Promise.resolve(failure<Registration>("Registration edits are unavailable in real mode."))),
    generateTeams: (ctx, input) => run(() => isDemoMode
      ? generateTeams(ctx, input)
      : generateTeamsAction({
        eventId: input.eventId,
        teamCount: input.teamCount,
        seed: input.seed,
        confirmReplace: input.confirmRegenerate,
      })),
    moveTeamMember: (ctx, input) => run(() => isDemoMode
      ? moveTeamMember(ctx, input)
      : moveTeamMemberAction(input)),
    reassignCaptain: (ctx, input) => run(async () => {
      if (isDemoMode) {
        const result = reassignCaptain(ctx, input);
        if (!result.ok) return result;
        const current = getDemoSnapshot().teamSets.find((item) => item.eventId === input.eventId);
        return current
          ? { ok: true, data: current.teams.find((team) => team.id === input.teamId) ?? result.data }
          : result;
      }
      return reassignCaptainAction({ teamId: input.teamId, userId: input.userId });
    }),
    adminRemoveTeamMember: (ctx, input) => run(async () => {
      if (isDemoMode) {
        const result = adminRemoveTeamMember(ctx, input);
        if (!result.ok) return result;
        const current = getDemoSnapshot().teamSets.find((item) => item.eventId === input.eventId);
        return current
          ? { ok: true, data: current.teams.find((team) => team.id === input.teamId) ?? result.data }
          : result;
      }
      return adminRemoveMemberAction({ teamId: input.teamId, userId: input.userId });
    }),
    publishTeams: (ctx, input) => run(() => isDemoMode
      ? publishTeams(ctx, input)
      : publishTeamsAction(input)),
    saveResult: (ctx, input) => run(async () => {
      if (isDemoMode) return saveResult(ctx, input);
      const current = snapshot?.results.find((item) => item.eventId === input.eventId);
      return saveResultAction({
        eventId: input.eventId,
        published: current?.published ?? false,
        summary: input.summary?.en.trim() ? input.summary : null,
        placements: input.placements,
      });
    }),
    publishResult: (ctx, input) => run(async () => {
      if (isDemoMode) return publishResult(ctx, input);
      const current = snapshot?.results.find((item) => item.eventId === input.eventId);
      return saveResultAction({
        eventId: input.eventId,
        published: input.published,
        summary: current?.summary?.en.trim() ? current.summary : null,
        placements: current?.placements ?? [],
      });
    }),
    approveAlumni: (ctx, input) => run(() => isDemoMode
      ? approveAlumni(ctx, input)
      : reviewAlumniAction({ id: input.profileId, decision: "approved" })),
    rejectAlumni: (ctx, input) => run(() => isDemoMode
      ? rejectAlumni(ctx, input)
      : reviewAlumniAction({ id: input.profileId, decision: "rejected" })),
    addCommitteeMember: (ctx, input) => run(() => isDemoMode
      ? addCommitteeMember(ctx, input)
      : addCommitteeMemberAction({ ...input, role: "admin" })),
    setCommitteeActive: (ctx, input) => run(() => isDemoMode
      ? setCommitteeActive(ctx, input)
      : setCommitteeActiveAction({ id: input.memberId, active: input.active })),
    removeCommitteeMember: (ctx, input) => run(() => isDemoMode
      ? removeCommitteeMember(ctx, input)
      : removeCommitteeMemberAction({ id: input.memberId })),
    recordExport: (ctx, input) => run(() => isDemoMode
      ? recordExport(ctx, input)
      : recordExportAction({ label: input.label, rowCount: input.rowCount })),
    setComplaintStatus: (ctx, input) => run(() => isDemoMode
      ? setComplaintStatus(ctx, input)
      : Promise.resolve(failure<AdminData["complaints"][number]>("Complaints are unavailable in real mode."))),
    markComplaintRead: (ctx, input) => run(() => isDemoMode
      ? markComplaintRead(ctx, input)
      : Promise.resolve(failure<AdminData["complaints"][number]>("Complaints are unavailable in real mode."))),
    escalateComplaint: (ctx, input) => run(() => isDemoMode
      ? escalateComplaint(ctx, input)
      : Promise.resolve(failure<AdminData["complaints"][number]>("Complaints are unavailable in real mode."))),
    setPayment: (input) => run(() => isDemoMode
      ? adminSetRegistrationFlags(
        { viewer, now: new Date().toISOString() },
        { registrationId: input.registrationId, operation: input.decision === "reopen" || input.decision === "refunded" ? "reject" : input.decision },
      )
      : setPaymentAction(input)),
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
  }), [notify, refresh, run, snapshot, viewer]);

  const data = isDemoMode ? demoState : snapshot;
  const value = useMemo<AdminDataValue | null>(() => data ? ({
    data,
    loading: isDemoMode ? !demoHydrated : loading,
    refresh,
    actions,
  }) : null, [actions, data, demoHydrated, loading, refresh]);
  if (isDemoMode && !demoHydrated) {
    return createElement(
      "section",
      { className: "min-h-[65vh] px-4 py-16 sm:px-6 lg:px-8", role: "status" },
      createElement("div", { className: "mx-auto max-w-7xl text-sm text-muted" }, "Loading demo workspace…"),
    );
  }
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

