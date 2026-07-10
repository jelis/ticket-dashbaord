import { STATUS_LABELS, type TicketStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<TicketStatus, string> = {
  open: "bg-blue-500/12 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  in_progress:
    "bg-yellow-500/15 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300",
  resolved:
    "bg-green-500/14 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  closed: "bg-gray-500/14 text-gray-700 dark:bg-gray-400/15 dark:text-gray-300",
};

/** Small dot in the same hue as the status pill, for column headers. */
export const STATUS_DOT_CLASSES: Record<TicketStatus, string> = {
  open: "bg-blue-600 dark:bg-blue-300",
  in_progress: "bg-yellow-600 dark:bg-yellow-300",
  resolved: "bg-green-600 dark:bg-green-300",
  closed: "bg-gray-500 dark:bg-gray-300",
};

export function StatusBadge({
  status,
  className,
}: {
  status: TicketStatus;
  className?: string;
}) {
  return (
    <span
      data-testid="status-badge"
      data-status={status}
      className={cn(
        "inline-flex items-center rounded-full px-2.75 py-1 text-xs font-medium",
        STATUS_STYLES[status],
        className,
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
