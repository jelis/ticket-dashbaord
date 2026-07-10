"use client";

import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useRelatedTickets } from "@/hooks/use-tickets";

/**
 * Section content for the detail sidebar panel — the panel itself
 * provides the card chrome.
 */
export function RelatedTickets({ ticketId }: { ticketId: number }) {
  const { data, isPending, isError, isFetching, refetch } = useRelatedTickets(
    ticketId,
    3,
  );

  return (
    <div className="flex flex-col gap-2">
      {isPending && (
        <div className="flex flex-col gap-2" data-testid="related-skeleton">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}
      {isError && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12.5px] text-destructive">
            Could not load related tickets.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="shrink-0 rounded-[7px] border border-input bg-card px-2.5 py-1.25 text-[11.5px] text-subtle transition-colors hover:border-ring/60 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            Try again
          </button>
        </div>
      )}
      {data && data.length === 0 && (
        <p className="text-[12.5px] text-muted-foreground">
          No related tickets found.
        </p>
      )}
      {data?.map((ticket) => (
        <Link
          key={ticket.id}
          href={`/tickets/${ticket.id}`}
          className="flex flex-col gap-1.25 rounded-[9px] border border-input bg-card px-2.5 py-2.25 transition-colors hover:border-ring/60"
        >
          <span className="truncate text-[12.5px] font-medium">
            {ticket.title}
          </span>
          <span className="flex items-center gap-1.75">
            <StatusBadge
              status={ticket.status}
              className="px-2 py-0.5 text-[10.5px]"
            />
            <span
              className="font-mono text-[10.5px] text-faint"
              title={`same category ${ticket.sameCategory ? "yes" : "no"} · tag overlap ${ticket.tagOverlapRatio.toFixed(3)}`}
            >
              score {ticket.score.toFixed(3)}
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}
