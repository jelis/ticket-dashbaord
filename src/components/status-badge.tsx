import { Pill, type PillTone } from "@/components/uikit";
import { STATUS_LABELS, type TicketStatus } from "@/lib/constants";

const STATUS_TONES: Record<TicketStatus, PillTone> = {
  open: "blue",
  in_progress: "yellow",
  resolved: "green",
  closed: "gray",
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
    <Pill
      tone={STATUS_TONES[status]}
      data-testid="status-badge"
      data-status={status}
      className={className}
    >
      {STATUS_LABELS[status]}
    </Pill>
  );
}
