"use client";

import { Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { NewTicketDialog } from "@/components/new-ticket-dialog";
import { STATUS_DOT_CLASSES } from "@/components/status-badge";
import { TicketCard, ticketCode } from "@/components/ticket-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useMoveTicketStatus, useTickets } from "@/hooks/use-tickets";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

export default function TicketsPage() {
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | "all">(
    "all",
  );
  const [search, setSearch] = useState("");
  const [showNewTicket, setShowNewTicket] = useState(false);

  const { data: tickets, isPending, isError, error, refetch } = useTickets(
    priorityFilter === "all" ? {} : { priority: priorityFilter },
  );
  const moveTicketStatus = useMoveTicketStatus();
  const [draggedTicketId, setDraggedTicketId] = useState<number | null>(null);
  const [activeDropStatus, setActiveDropStatus] =
    useState<TicketStatus | null>(null);

  const ticketsByStatus = useMemo(() => {
    const grouped: Record<TicketStatus, NonNullable<typeof tickets>> = {
      open: [],
      in_progress: [],
      resolved: [],
      closed: [],
    };

    if (!tickets) {
      return grouped;
    }

    const query = search.trim().toLowerCase();
    tickets.forEach((ticket) => {
      if (
        query &&
        !ticket.title.toLowerCase().includes(query) &&
        !ticketCode(ticket.id).toLowerCase().includes(query)
      ) {
        return;
      }
      if (ticket.status in grouped) {
        grouped[ticket.status].push(ticket);
      }
    });

    return grouped;
  }, [tickets, search]);

  function handleDragStart(ticketId: number) {
    setDraggedTicketId(ticketId);
  }

  function handleDragEnd() {
    setDraggedTicketId(null);
    setActiveDropStatus(null);
  }

  function handleDrop(status: TicketStatus) {
    if (draggedTicketId === null) {
      return;
    }

    const draggedTicket = tickets?.find(
      (ticket) => ticket.id === draggedTicketId,
    );
    if (draggedTicket && draggedTicket.status !== status) {
      moveTicketStatus.mutate({ id: draggedTicketId, status });
    }

    handleDragEnd();
  }

  return (
    <div className="space-y-5.5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[21px] font-semibold tracking-tight">Tickets</h1>
        <Button
          onClick={() => setShowNewTicket(true)}
          className="h-9.5 gap-1.5 bg-violet-600 px-4 text-sm text-white hover:bg-violet-500"
        >
          <Plus className="size-4" aria-hidden />
          New Ticket
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={priorityFilter}
          onChange={(event) =>
            setPriorityFilter(event.target.value as TicketPriority | "all")
          }
          aria-label="Filter by priority"
          className="h-9 rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground outline-none focus-visible:border-ring"
        >
          <option value="all">All</option>
          {[...TICKET_PRIORITIES].reverse().map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_LABELS[priority]}
            </option>
          ))}
        </select>

        <Input
          type="text"
          placeholder="Search tickets..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-9 max-w-80 min-w-45 flex-1 bg-card text-[13px]"
        />
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertTitle>Failed to load tickets</AlertTitle>
          <AlertDescription className="flex items-center gap-3">
            {error.message}
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isPending ? (
        <div className="flex items-start gap-3.5 overflow-x-auto pb-2">
          {TICKET_STATUSES.map((status) => (
            <div
              key={status}
              className="min-w-65 flex-1 rounded-[14px] border border-border bg-surface p-3 md:max-w-80"
            >
              <Skeleton className="h-5 w-24" />
              <div className="mt-3 space-y-2">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-start gap-3.5 overflow-x-auto pb-2">
          {TICKET_STATUSES.map((status) => {
            const columnTickets = ticketsByStatus[status];
            return (
              <section
                key={status}
                aria-label={STATUS_LABELS[status]}
                className={cn(
                  "min-w-65 flex-1 rounded-[14px] border border-border bg-surface p-3 transition-colors md:max-w-80",
                  activeDropStatus === status &&
                    "border-violet-500/60 bg-violet-500/10",
                )}
                onDragOver={(event) => {
                  event.preventDefault();
                  setActiveDropStatus(status);
                }}
                onDragLeave={() => {
                  if (activeDropStatus === status) {
                    setActiveDropStatus(null);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  handleDrop(status);
                }}
              >
                <div className="flex items-center gap-2 px-1 pt-1 pb-3">
                  <span
                    className={cn(
                      "size-1.75 rounded-full",
                      STATUS_DOT_CLASSES[status],
                    )}
                    aria-hidden
                  />
                  <span className="text-[12.5px] font-semibold text-subtle">
                    {STATUS_LABELS[status]}
                  </span>
                  <span className="ml-auto rounded-full bg-muted px-2 py-px text-[11px] font-medium text-faint">
                    {columnTickets.length}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {columnTickets.map((ticket) => (
                    <TicketCard
                      key={ticket.id}
                      ticket={ticket}
                      draggable
                      isDragging={draggedTicketId === ticket.id}
                      onDragStart={handleDragStart}
                      onDragEnd={handleDragEnd}
                    />
                  ))}
                  {columnTickets.length === 0 && (
                    <p className="px-1 py-4.5 text-center text-xs text-faint">
                      No tickets
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <NewTicketDialog
        open={showNewTicket}
        onClose={() => setShowNewTicket(false)}
      />
    </div>
  );
}
