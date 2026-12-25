"use client";

import { useContext, useEffect, useState } from "react";
import type { Viewer } from "@/lib/types";
import {
  getUnreadComplaintCount,
} from "@/app/actions/session";
import { authClient } from "@/lib/auth/auth-client";
import { ViewerContext } from "@/lib/auth/viewer-context";
import { isDemoMode } from "@/lib/demo-mode";
import { switchDemoViewer } from "@/lib/demo/actions";
import { countUnreadComplaintsFor } from "@/lib/demo/visibility";
import { getDemoSnapshot, useDemoState } from "@/lib/demo/store";

export const isDemo = isDemoMode;

const guestViewer: Viewer = {
  id: null,
  role: "guest",
  name: "Guest",
  email: null,
  year: null,
};

export function useViewer(): Viewer {
  return useContext(ViewerContext);
}

export function useUnreadCount(): number {
  const demoState = useDemoState();
  const viewer = useViewer();
  const [authUnread, setAuthUnread] = useState<{
    viewerId: string;
    count: number;
  } | null>(null);

  useEffect(() => {
    if (isDemo || (viewer.role !== "admin" && viewer.role !== "advisor")) {
      return;
    }

    let active = true;
    void getUnreadComplaintCount()
      .then((count) => {
        if (active && viewer.id) setAuthUnread({ viewerId: viewer.id, count });
      })
      .catch((error: unknown) => {
        console.error("Unable to load unread complaint count.", error);
      });
    return () => {
      active = false;
    };
  }, [viewer.id, viewer.role]);

  if (isDemo) {
    if (viewer.role !== "admin" && viewer.role !== "advisor") return 0;
    return countUnreadComplaintsFor(demoState.viewer);
  }
  return viewer.role === "admin" || viewer.role === "advisor"
    ? authUnread?.viewerId === viewer.id ? authUnread.count : 0
    : 0;
}

export function signIn(): void {
  if (isDemo) {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("tcw:demo-open"));
    }
    return;
  }

  const callbackURL = `${window.location.pathname}${window.location.search}`;
  void authClient.signIn.social({
    provider: "google",
    callbackURL,
    errorCallbackURL: "/auth/error",
  }).then(({ error }) => {
    if (error) throw new Error(error.message);
  });
}

export function signOut(): void {
  if (isDemo) {
    const result = switchDemoViewer(
      { viewer: getDemoSnapshot().viewer, now: new Date().toISOString() },
      guestViewer,
    );
    if (!result.ok) throw new Error(result.message);
    return;
  }

  void authClient.signOut().then(({ error }) => {
    if (error) throw new Error(error.message);
    window.dispatchEvent(new Event("tcw:auth-router-refresh"));
  });
}

export function refreshViewer(viewer: Viewer): void {
  if (!isDemo && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<Viewer>("tcw:auth-viewer-refresh", {
      detail: viewer,
    }));
  }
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
