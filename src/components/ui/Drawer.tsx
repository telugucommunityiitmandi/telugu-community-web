"use client";

import { createPortal } from "react-dom";
import { useRef, type MouseEvent, type ReactNode } from "react";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { useMounted } from "@/components/ui/useMounted";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  ariaLabel?: string;
  className?: string;
}

export function Drawer({
  open,
  onClose,
  children,
  ariaLabel = "Drawer",
  className = "",
}: DrawerProps) {
  const mounted = useMounted();
  const drawerRef = useRef<HTMLDivElement>(null);
  useFocusTrap(drawerRef, open && mounted, onClose);

  if (!open || !mounted) return null;

  const closeFromBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-text/60"
      onClick={closeFromBackdrop}
    >
      <div
        ref={drawerRef}
        className={`h-full w-full max-w-md overflow-y-auto border-l border-border bg-bg p-5 text-text shadow-xl sm:p-7 ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
