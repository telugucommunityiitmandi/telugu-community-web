"use client";

import { useCallback, useContext, useEffect, useState } from "react";
import type { Viewer } from "@/lib/types";
import {
  getUnreadComplaintCount,
} from "@/app/actions/session";
import { authClient } from "@/lib/auth/auth-client";
import { ViewerContext } from "@/lib/auth/viewer-context";

export function useViewer(): Viewer {
  return useContext(ViewerContext);
}

export function useUnreadCount(): number {
  const viewer = useViewer();
  const [authUnread, setAuthUnread] = useState<{
    viewerId: string;
    count: number;
  } | null>(null);

  const refetch = useCallback(async () => {
    if (viewer.role !== "admin" && viewer.role !== "advisor") return;
    try {
      const count = await getUnreadComplaintCount();
      if (viewer.id) setAuthUnread({ viewerId: viewer.id, count });
    } catch (error: unknown) {
      console.error("Unable to load unread complaint count.", error);
    }
  }, [viewer.id, viewer.role]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refetch(); }, 0);
    const onChanged = () => { void refetch(); };
    window.addEventListener("tcw:unread-changed", onChanged);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("tcw:unread-changed", onChanged);
    };
  }, [refetch]);

  return viewer.role === "admin" || viewer.role === "advisor"
    ? authUnread?.viewerId === viewer.id ? authUnread.count : 0
    : 0;
}

export function signIn(): void {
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
  void authClient.signOut().then(({ error }) => {
    if (error) throw new Error(error.message);
    window.dispatchEvent(new Event("tcw:auth-router-refresh"));
  });
}

export function refreshViewer(viewer: Viewer): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<Viewer>("tcw:auth-viewer-refresh", {
      detail: viewer,
    }));
  }
}
