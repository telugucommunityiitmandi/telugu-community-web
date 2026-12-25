"use client";

import { useState, useSyncExternalStore } from "react";

/** Google refuses OAuth inside embedded webviews (Instagram, Facebook, etc.). */
const isInApp = () => /Instagram|FBAN|FBAV|FB_IAB|Line\/|; wv\)/i.test(navigator.userAgent);
const never = () => () => {};

export function InAppBrowserNotice() {
  const inApp = useSyncExternalStore(never, isInApp, () => false);
  const [copied, setCopied] = useState(false);
  if (!inApp) return null;
  return (
    <div role="status" className="border-b border-border bg-gold-soft px-4 py-3 text-center text-sm">
      To sign in, open this page in Chrome or Safari.{" "}
      <button
        type="button"
        className="btn bo ml-2"
        onClick={() => void navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true))}
      >
        {copied ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}
