import { Pill, pillToneClass, type PillTone } from "@/components/uikit";
import { PRIORITY_LABELS, type TicketPriority } from "@/lib/constants";

const PRIORITY_TONES: Record<TicketPriority, PillTone> = {
  urgent: "red",
  high: "orange",
  medium: "yellow",
  low: "gray",
};

/** Tint classes per priority, for non-pill elements (detail-page picker). */
export const PRIORITY_PILL_STYLES: Record<TicketPriority, string> =
  Object.fromEntries(
    Object.entries(PRIORITY_TONES).map(([priority, tone]) => [
      priority,
      pillToneClass(tone),
    ]),
  ) as Record<TicketPriority, string>;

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
    <Pill
      tone={PRIORITY_TONES[priority]}
      data-testid="priority-badge"
      data-priority={priority}
      className={className}
    >
      {PRIORITY_LABELS[priority]}
    </Pill>
  );
}
