"use client";

import { useEffect } from "react";

import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Lightweight centered overlay dialog: backdrop click and Escape close it.
 */
export function Modal({ open, onClose, title, children, className }: ModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-backdrop p-3 backdrop-blur-[6px] sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className={cn(
          "max-h-[88vh] w-full max-w-130 animate-[sheet-in_220ms_cubic-bezier(0.16,1,0.3,1)_both] overflow-y-auto rounded-t-3xl border border-border bg-popover p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)] sm:rounded-2xl",
          className,
        )}
      >
        <div className="mb-4.5 text-[17px] font-semibold">{title}</div>
        {children}
      </div>
    </div>
  );
}
