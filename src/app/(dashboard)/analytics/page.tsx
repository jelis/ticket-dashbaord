"use client";

import { useMemo } from "react";

import { TicketVolumeChart } from "@/components/ticket-volume-chart";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTickets } from "@/hooks/use-tickets";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export default function AnalyticsPage() {
  const { data: tickets, isPending, isError, error, refetch } = useTickets({});

  const stats = useMemo(() => {
    if (!tickets) {
      return null;
    }

    const finished = tickets.filter(
      (ticket) => ticket.status === "resolved" || ticket.status === "closed",
    );
    // Approximation: tickets don't carry a resolvedAt timestamp, so the
    // last update of a resolved/closed ticket stands in for resolution time.
    const avgResolutionDays =
      finished.length > 0
        ? finished.reduce(
            (sum, ticket) =>
              sum +
              (new Date(ticket.updatedAt).getTime() -
                new Date(ticket.createdAt).getTime()),
            0,
          ) /
          finished.length /
          DAY_MS
        : null;

    const weekAgo = Date.now() - WEEK_MS;
    return [
      { label: "Total Tickets", value: String(tickets.length) },
      {
        label: "Open",
        value: String(
          tickets.filter((ticket) => ticket.status === "open").length,
        ),
      },
      {
        label: "Avg Resolution",
        value:
          avgResolutionDays === null
            ? "—"
            : `${avgResolutionDays.toFixed(1)} days`,
      },
      {
        label: "Resolved This Week",
        value: String(
          tickets.filter(
            (ticket) =>
              ticket.status === "resolved" &&
              new Date(ticket.updatedAt).getTime() >= weekAgo,
          ).length,
        ),
      },
    ];
  }, [tickets]);

  return (
    <div className="space-y-6">
      <h1 className="text-[21px] font-semibold tracking-tight">Analytics</h1>

      {isError && (
        <Alert variant="destructive">
          <AlertTitle>Failed to load analytics</AlertTitle>
          <AlertDescription className="flex items-center gap-3">
            {error.message}
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {isPending || !stats
          ? Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-22 w-full rounded-xl" />
            ))
          : stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-border bg-card px-4.5 py-4"
              >
                <p className="mb-2 text-[11.5px] text-muted-foreground">
                  {stat.label}
                </p>
                <p className="font-mono text-2xl font-semibold">
                  {stat.value}
                </p>
              </div>
            ))}
      </div>

      <div className="rounded-[14px] border border-border bg-surface p-4.5">
        <div className="mb-3">
          <h2 className="text-[13.5px] font-semibold">Ticket Volume</h2>
          <p className="text-[11.5px] text-muted-foreground">
            Created per day · last 14 days
          </p>
        </div>
        {isPending || !tickets ? (
          <Skeleton className="h-70 w-full rounded-lg" />
        ) : (
          <TicketVolumeChart tickets={tickets} />
        )}
      </div>
    </div>
  );
}
