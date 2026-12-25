"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: { render(el: HTMLElement, options: Record<string, unknown>): string; remove(id: string): void };
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Tokens are single-use: bump `resetKey` after every submit. */
export function TurnstileWidget({
  action,
  onToken,
  resetKey = 0,
}: {
  action: "anonymous_complaint" | "case_code" | "alumni_optin";
  onToken: (token: string | null) => void;
  resetKey?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  useEffect(() => {
    callback.current = onToken;
  }, [onToken]);

  useEffect(() => {
    const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    let widgetId: string | undefined;
    let timer: number | undefined;
    let cancelled = false;
    callback.current(null);
    if (!document.querySelector(`script[src="${SRC}"]`)) {
      const script = document.createElement("script");
      script.src = SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    const render = () => {
      if (cancelled || !ref.current || !sitekey) return;
      if (!window.turnstile) {
        timer = window.setTimeout(render, 200);
        return;
      }
      widgetId = window.turnstile.render(ref.current, {
        sitekey,
        action,
        callback: (token: string) => callback.current(token),
        "expired-callback": () => callback.current(null),
        "error-callback": () => callback.current(null),
      });
    };
    render();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [action, resetKey]);

  return <div ref={ref} className="min-h-[65px]" />;
}
