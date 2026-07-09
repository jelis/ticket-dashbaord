import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, type TicketStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<TicketStatus, string> = {
  open: "border-blue-500/40 bg-blue-500/15 text-blue-700 dark:text-blue-300",
  in_progress:
    "border-yellow-500/40 bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
  resolved:
    "border-green-500/40 bg-green-500/15 text-green-700 dark:text-green-300",
  closed: "border-gray-500/40 bg-gray-500/15 text-gray-600 dark:text-gray-300",
};

export function StatusBadge({
  status,
  className,
}: {
  status: TicketStatus;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      data-testid="status-badge"
      data-status={status}
      className={cn(STATUS_STYLES[status], className)}
    >
      {STATUS_LABELS[status]}
    </Badge>
  );
}
