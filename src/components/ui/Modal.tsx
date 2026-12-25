"use client";

import { createPortal } from "react-dom";
import { useRef, type MouseEvent, type ReactNode } from "react";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { useMounted } from "@/components/ui/useMounted";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  ariaLabel?: string;
  className?: string;
}

export function Modal({
  open,
  onClose,
  children,
  ariaLabel = "Dialog",
  className = "",
}: ModalProps) {
  const mounted = useMounted();
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, open && mounted, onClose);

  if (!open || !mounted) return null;

  const closeFromBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-text/60 p-4"
      onClick={closeFromBackdrop}
    >
      <div
        ref={dialogRef}
        className={`max-h-[calc(100vh-2rem)] w-full max-w-xl overflow-y-auto border border-border bg-bg p-5 text-text shadow-xl sm:p-7 ${className}`.trim()}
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
