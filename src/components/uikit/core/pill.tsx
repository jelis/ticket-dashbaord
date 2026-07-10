import * as React from "react";

import { cn } from "@/lib/utils";

export type PillTone =
  | "blue"
  | "yellow"
  | "green"
  | "gray"
  | "red"
  | "orange"
  | "violet"
  | "amber"
  | "emerald"
  | "slate";

/** Soft tinted fill + readable text in both themes, one hue per tone. */
const PILL_TONE_CLASSES: Record<PillTone, string> = {
  blue: "bg-blue-500/12 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  yellow:
    "bg-yellow-500/15 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300",
  green:
    "bg-green-500/14 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  gray: "bg-gray-500/14 text-gray-700 dark:bg-gray-400/15 dark:text-gray-300",
  red: "bg-red-500/12 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  orange:
    "bg-orange-500/14 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  violet:
    "bg-violet-500/12 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  amber:
    "bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  emerald:
    "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  slate:
    "bg-slate-500/10 text-slate-700 dark:bg-slate-400/15 dark:text-slate-300",
};

const PILL_BORDER_CLASSES: Record<PillTone, string> = {
  blue: "border-blue-500/20",
  yellow: "border-yellow-500/20",
  green: "border-green-500/20",
  gray: "border-gray-500/20",
  red: "border-red-500/20",
  orange: "border-orange-500/20",
  violet: "border-violet-500/20",
  amber: "border-amber-500/20",
  emerald: "border-emerald-500/20",
  slate: "border-slate-500/20",
};

/** Raw tint classes for a tone, for elements that aren't pills (e.g. the
 * priority picker buttons on the ticket detail page). */
export function pillToneClass(tone: PillTone): string {
  return PILL_TONE_CLASSES[tone];
}

export interface PillProps extends React.ComponentProps<"span"> {
  tone: PillTone;
  /** Adds a subtle border in the pill's hue (workload-badge style). */
  bordered?: boolean;
}

/**
 * Rounded status pill used for ticket status, priority, and agent
 * workload. Data attributes pass through for tests.
 */
export function Pill({
  tone,
  bordered = false,
  className,
  children,
  ...props
}: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.75 py-1 text-xs font-medium",
        PILL_TONE_CLASSES[tone],
        bordered && ["border", PILL_BORDER_CLASSES[tone]],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
