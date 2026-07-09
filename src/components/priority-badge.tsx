import { Badge } from "@/components/ui/badge";
import { PRIORITY_LABELS, type TicketPriority } from "@/lib/constants";
import { cn } from "@/lib/utils";

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  urgent: "border-red-500/40 bg-red-500/15 text-red-700 dark:text-red-300",
  high: "border-orange-500/40 bg-orange-500/15 text-orange-700 dark:text-orange-300",
  medium:
    "border-yellow-500/40 bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
  low: "border-gray-500/40 bg-gray-500/15 text-gray-600 dark:text-gray-300",
};

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TicketPriority;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      data-testid="priority-badge"
      data-priority={priority}
      className={cn(PRIORITY_STYLES[priority], className)}
    >
      {PRIORITY_LABELS[priority]}
    </Badge>
  );
}
