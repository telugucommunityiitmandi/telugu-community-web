"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getRoleLabel } from "@/lib/labels";
import type { Viewer } from "@/lib/types";

interface AccountMenuProps {
  viewer: Viewer;
  unreadCount: number;
  onSignOut: () => void;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AccountMenu({ viewer, unreadCount, onSignOut }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = "account-menu-panel";
  const canOpenAdmin = viewer.role === "admin" || viewer.role === "advisor";

  useEffect(() => {
    if (!open) return;

    const firstItem = menuRef.current?.querySelector<HTMLElement>("a[href], button:not([disabled])");
    firstItem?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.parentElement?.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const signOut = () => {
    setOpen(false);
    onSignOut();
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        className="flex min-h-11 items-center gap-2 border border-border px-2.5 text-sm font-medium hover:bg-surface"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
      >
        <span
          aria-hidden="true"
          className="flex size-8 items-center justify-center bg-accent text-xs font-semibold text-on-inverse"
        >
          {initials(viewer.name)}
        </span>
        <span className="max-w-36 truncate">{viewer.name}</span>
      </button>
      <div
        ref={menuRef}
        id={menuId}
        hidden={!open}
        className="dd absolute right-0 top-full z-50 mt-2 w-64 border border-border bg-bg p-2 text-text shadow-lg"
      >
        <div className="border-b border-border px-3 py-3">
          <p className="truncate text-sm font-semibold">{viewer.name}</p>
          <span className="mt-2 inline-flex min-h-7 items-center border border-border-strong bg-gold-soft px-2 text-xs font-semibold text-gold-text">
            {getRoleLabel(viewer.role)}
          </span>
        </div>
        {canOpenAdmin && (
          <Link
            href="/admin"
            className="flex min-h-11 items-center justify-between gap-3 px-3 text-sm no-underline hover:bg-surface"
            onClick={() => setOpen(false)}
          >
            <span>Admin console</span>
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
          className="flex min-h-11 w-full items-center px-3 text-left text-sm text-muted hover:bg-surface hover:text-text"
          onClick={signOut}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
