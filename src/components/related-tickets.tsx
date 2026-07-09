"use client";

import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useRelatedTickets } from "@/hooks/use-tickets";

export function RelatedTickets({ ticketId }: { ticketId: number }) {
  const { data, isPending, isError } = useRelatedTickets(ticketId, 3);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Related tickets</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isPending && (
          <div className="space-y-3" data-testid="related-skeleton">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}
        {isError && (
          <p className="text-sm text-destructive">
            Could not load related tickets.
          </p>
        )}
        {data && data.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No related tickets found.
          </p>
        )}
        {data?.map((ticket) => (
          <Link
            key={ticket.id}
            href={`/tickets/${ticket.id}`}
            className="block rounded-md border p-3 transition-colors hover:bg-accent"
          >
            <p className="line-clamp-2 text-sm font-medium">{ticket.title}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <StatusBadge status={ticket.status} />
              <span
                className="font-mono text-xs text-muted-foreground"
                title={`trigram ${ticket.trgmSimilarity.toFixed(3)} · tags ${ticket.tagOverlapRatio.toFixed(3)}`}
              >
                score {ticket.score.toFixed(3)}
              </span>
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
