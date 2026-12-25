"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type FeedbackTone = "success" | "error";
interface FeedbackMessage {
  tone: FeedbackTone;
  message: string;
}
interface AdminFeedbackValue {
  notify: (feedback: FeedbackMessage) => void;
  clear: () => void;
  feedback: FeedbackMessage | null;
}

const AdminFeedbackContext = createContext<AdminFeedbackValue | null>(null);

export function AdminFeedbackProvider({ children }: { children: ReactNode }) {
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const timer = useRef<number | null>(null);

  const clear = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setFeedback(null);
  }, []);

  const notify = useCallback((next: FeedbackMessage) => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setFeedback(next);
    if (next.tone === "success") {
      timer.current = window.setTimeout(() => {
        timer.current = null;
        setFeedback(null);
      }, 6000);
    }
  }, []);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  return (
    <AdminFeedbackContext.Provider value={{ notify, clear, feedback }}>
      {children}
    </AdminFeedbackContext.Provider>
  );
}

export function useAdminFeedback(): AdminFeedbackValue {
  const value = useContext(AdminFeedbackContext);
  if (!value) throw new Error("useAdminFeedback must be used within AdminFeedbackProvider.");
  return value;
}
