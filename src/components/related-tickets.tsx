"use client";

import { useEffect, useState, type SyntheticEvent } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useRelatedTickets } from "@/hooks/use-tickets";

/**
 * Section content for the detail sidebar panel — the panel itself
 * provides the card chrome.
 */
export function RelatedTickets({ ticketId }: { ticketId: number }) {
  const [inputValue, setInputValue] = useState("3");
  const [limit, setLimit] = useState(3);
  const [validationMessage, setValidationMessage] = useState<string | null>(
    null,
  );
  const { data, isPending, isError, isFetching, refetch } = useRelatedTickets(
    ticketId,
    limit,
  );
  const solvedTickets = data?.filter((ticket) => ticket.solution);
  const visibleTickets =
    solvedTickets && solvedTickets.length > 0 ? solvedTickets : data;

  useEffect(() => {
    setInputValue("3");
    setLimit(3);
    setValidationMessage(null);
  }, [ticketId]);

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextLimit = Number(inputValue);
    if (!Number.isInteger(nextLimit) || nextLimit < 1 || nextLimit > 20) {
      setValidationMessage("Choose a number between 1 and 20.");
      return;
    }

    setValidationMessage(null);

    if (nextLimit === limit) {
      refetch();
      return;
    }

    setLimit(nextLimit);
  }

  return (
    <div className="flex flex-col gap-2">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <div className="flex items-end gap-2">
          <label className="flex-1 space-y-1.25 text-[11.5px] font-medium text-muted-foreground">
            <span>How many related tickets do you want to see?</span>
            <Input
              type="number"
              min={1}
              max={20}
              step={1}
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
              aria-describedby={
                validationMessage ? "related-tickets-help" : undefined
              }
            />
          </label>
          <Button
            type="submit"
            size="sm"
            className="h-8.5 shrink-0 px-3.5 text-[12px]"
          >
            Search
          </Button>
        </div>
        <p className="text-[11.5px] text-muted-foreground">
          Enter a value from 1 to 20 and reload the suggestions.
        </p>
        {validationMessage && (
          <p id="related-tickets-help" className="text-[11.5px] text-destructive">
            {validationMessage}
          </p>
        )}
      </form>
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
      {visibleTickets?.map((ticket) => (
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
              className={
                ticket.solution
                  ? "rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300"
                  : "rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10.5px] font-medium text-amber-700 dark:text-amber-300"
              }
            >
              {ticket.solution ? "Has solution" : "Similar, no solution yet"}
            </span>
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
