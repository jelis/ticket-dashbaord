"use client";

import { STATUS_LABELS, type TicketStatus } from "@/lib/constants";
import { getValidNextStatuses } from "@/lib/services/ticket-status";

interface TicketStatusActionsProps {
  status: TicketStatus;
  onTransition: (next: TicketStatus) => void;
  isPending?: boolean;
}

/**
 * Renders one button per valid next status. Terminal statuses
 * (closed) render an explanatory hint instead.
 */
export function TicketStatusActions({
  status,
  onTransition,
  isPending = false,
}: TicketStatusActionsProps) {
  const nextStatuses = getValidNextStatuses(status);

  if (nextStatuses.length === 0) {
    return (
      <p className="text-[12.5px] text-muted-foreground">
        This ticket is closed — no further status changes are possible.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {nextStatuses.map((next) => (
        <button
          key={next}
          type="button"
          disabled={isPending}
          onClick={() => onTransition(next)}
          className="rounded-[7px] border border-input bg-card px-2.5 py-1.25 text-[11.5px] text-subtle transition-colors hover:border-ring/60 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
        >
          <span aria-hidden>→ </span>
          <span className="sr-only">Move to </span>
          {STATUS_LABELS[next]}
        </button>
      ))}
    </div>
  );
}
