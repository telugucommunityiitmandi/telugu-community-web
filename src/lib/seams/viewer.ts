"use client";

import type { Viewer } from "@/lib/types";
import { switchDemoViewer } from "@/lib/demo/actions";
import { countUnreadComplaintsFor } from "@/lib/demo/visibility";
import { getDemoSnapshot, useDemoState, useHydrated } from "@/lib/demo/store";
import { useViewer as useDemoViewer } from "@/lib/demo/viewer";

export const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

const guestViewer: Viewer = {
  id: null,
  role: "guest",
  name: "Guest",
  email: null,
  year: null,
};

export function useViewer(): Viewer {
  const viewer = useDemoViewer();
  const hydrated = useHydrated();
  return hydrated ? viewer : guestViewer;
}

export function useUnreadCount(): number {
  useDemoState();
  const viewer = useViewer();
  if (viewer.role !== "admin" && viewer.role !== "advisor") return 0;
  return countUnreadComplaintsFor(viewer);
}

export function signIn(): void {
  // Phase 2 calls Better Auth Google sign-in here.
  if (isDemo && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("tcw:demo-open"));
  }
}

export function signOut(): void {
  if (!isDemo) return;
  const result = switchDemoViewer(
    { viewer: getDemoSnapshot().viewer, now: new Date().toISOString() },
    guestViewer,
  );
  if (!result.ok) throw new Error(result.message);
}

export function previewAsAdmin(): void {
  if (!isDemo) return;
  const admin = getDemoSnapshot().committee.find(
    (member) => member.role === "admin" && member.active,
  );
  if (!admin) throw new Error("No active demo admin is available.");

  const result = switchDemoViewer(
    { viewer: getDemoSnapshot().viewer, now: new Date().toISOString() },
    { id: admin.id, role: "admin", name: admin.name, email: admin.email, year: null },
  );
  if (!result.ok) throw new Error(result.message);
}
