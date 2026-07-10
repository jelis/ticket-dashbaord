"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface FilterChipProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  /** Tailwind bg-* class for the color bar on the chip's left edge. */
  colorClassName?: string;
  className?: string;
}

/**
 * Rounded toggle chip for quick filters (e.g. ticket categories).
 * Active state uses the app's violet accent.
 */
export function FilterChip({
  active,
  onClick,
  children,
  colorClassName,
  className,
}: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-stretch overflow-hidden rounded-full border text-[12px] transition-colors",
        active
          ? "border-violet-500/40 bg-violet-500/10 text-foreground"
          : "border-input bg-card text-subtle hover:border-violet-500/40 hover:text-foreground",
        className,
      )}
    >
      {colorClassName && (
        <span className={cn("w-1.5", colorClassName)} aria-hidden />
      )}
      <span className="px-2.5 py-1.5">{children}</span>
    </button>
  );
}
