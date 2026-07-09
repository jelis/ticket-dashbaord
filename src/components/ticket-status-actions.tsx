"use client";

import { ArrowRight, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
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
      <p className="text-sm text-muted-foreground">
        This ticket is closed — no further status changes are possible.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {nextStatuses.map((next) => (
        <Button
          key={next}
          size="sm"
          disabled={isPending}
          onClick={() => onTransition(next)}
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <ArrowRight className="size-4" aria-hidden />
          )}
          Move to {STATUS_LABELS[next]}
        </Button>
      ))}
    </div>
  );
}
