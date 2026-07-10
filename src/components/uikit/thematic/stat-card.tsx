"use client";

import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: string | number;
  /** Short helper text shown bottom-right of the value. */
  description?: string;
  /** When set, the card renders as a selectable filter button. */
  onClick?: () => void;
  selected?: boolean;
  className?: string;
}

/**
 * Metric card: analytics stats and the clickable quick-filter cards on
 * the agents page. Interactive when `onClick` is provided.
 */
export function StatCard({
  label,
  value,
  description,
  onClick,
  selected = false,
  className,
}: StatCardProps) {
  const content = (
    <>
      <p className="text-[12.5px] font-medium text-muted-foreground">{label}</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="font-mono text-[26px] font-semibold leading-none">
          {value}
        </p>
        {description && (
          <p className="max-w-24 text-right text-[11.5px] text-muted-foreground">
            {description}
          </p>
        )}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className={cn(
          "rounded-[14px] border p-4 text-left transition-colors",
          "hover:border-violet-500/40 hover:bg-violet-500/5",
          selected
            ? "border-violet-500/50 bg-violet-500/8"
            : "border-border bg-card",
          className,
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={cn(
        "rounded-[14px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
        className,
      )}
    >
      {content}
    </div>
  );
}
