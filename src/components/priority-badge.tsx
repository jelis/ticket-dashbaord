import { PRIORITY_LABELS, type TicketPriority } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const PRIORITY_PILL_STYLES: Record<TicketPriority, string> = {
  urgent: "bg-red-500/12 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  high: "bg-orange-500/14 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  medium:
    "bg-yellow-500/16 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300",
  low: "bg-gray-500/12 text-gray-600 dark:bg-gray-400/15 dark:text-gray-300",
};

/** Small dot in the priority hue, for board cards. */
export const PRIORITY_DOT_CLASSES: Record<TicketPriority, string> = {
  urgent: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-yellow-500",
  low: "bg-gray-400",
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TicketPriority;
  className?: string;
}) {
  return (
    <span
      data-testid="priority-badge"
      data-priority={priority}
      className={cn(
        "inline-flex items-center rounded-full px-2.75 py-1 text-xs font-medium",
        PRIORITY_PILL_STYLES[priority],
        className,
      )}
    >
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
