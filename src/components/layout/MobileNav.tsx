"use client";

import Link from "next/link";
import { useEffect, type RefObject } from "react";
import { navigation } from "@/config/site";
import { getRoleLabel } from "@/lib/labels";
import type { Viewer } from "@/lib/types";

interface MobileNavProps {
  open: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  viewer: Viewer;
  unreadCount: number;
  triggerRef: RefObject<HTMLButtonElement | null>;
}

export function MobileNav({
  open,
  onClose,
  onSignIn,
  onSignOut,
  viewer,
  unreadCount,
  triggerRef,
}: MobileNavProps) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, triggerRef]);

  if (!open) return null;

  const closeAndFocus = () => {
    onClose();
    triggerRef.current?.focus();
  };

  return (
    <div
      id="mobile-navigation"
      className="dd absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-76px)] overflow-y-auto border-b border-border bg-bg px-5 py-4 shadow-lg md:hidden"
    >
      <nav aria-label="Mobile navigation">
        {navigation.map((item) =>
          item.href ? (
            <Link
              key={item.label}
              href={item.href}
              onClick={onClose}
              className="flex min-h-11 items-center border-b border-border font-medium no-underline"
            >
              {item.label}
            </Link>
          ) : (
            <section key={item.label} className="border-b border-border py-3">
              <h2 className="flex min-h-11 items-center text-sm font-semibold">{item.label}</h2>
              <ul className="ml-1 border-l-2 border-gold pl-3">
                {item.children?.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={onClose}
                      className="flex min-h-11 items-center text-sm text-muted no-underline hover:text-accent"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ),
        )}
      </nav>

      <section className="mt-4 border-t border-border pt-4" aria-label="Account">
        {viewer.role === "guest" ? (
          <button type="button" className="btn bo w-full" onClick={onSignIn}>
            Sign in
          </button>
        ) : (
          <>
            <p className="min-h-11 content-center font-semibold">{viewer.name}</p>
            <span className="inline-flex min-h-7 items-center border border-border-strong bg-gold-soft px-2 text-xs font-semibold text-gold-text">
              {getRoleLabel(viewer.role)}
            </span>
            {(viewer.role === "admin" || viewer.role === "advisor") && (
              <Link
                href="/admin"
                onClick={onClose}
                className="mt-3 flex min-h-11 items-center justify-between text-sm font-medium no-underline hover:text-accent"
              >
                Admin console
                {unreadCount > 0 && (
                  <span
                    aria-label={`${unreadCount} unread complaints`}
                    className="inline-flex min-w-6 items-center justify-center bg-accent px-1.5 py-0.5 text-xs font-semibold text-on-inverse"
                  >
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                closeAndFocus();
                onSignOut();
              }}
              className="mt-2 flex min-h-11 w-full items-center text-sm text-muted underline underline-offset-4 hover:text-text"
            >
              Sign out
            </button>
          </>
        )}
      </section>
    </div>
  );
}
