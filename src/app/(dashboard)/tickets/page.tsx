"use client";

import { ChevronDown, Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { useAuth } from "@/components/auth-provider";
import { NewTicketDialog } from "@/components/new-ticket-dialog";
import { STATUS_DOT_CLASSES } from "@/components/status-badge";
import { TicketCard, ticketCode } from "@/components/ticket-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dropdown,
  FilterChip,
  QueryErrorAlert,
  SearchField,
  UiButton,
  type DropdownGroup,
} from "@/components/uikit";
import { useAgents } from "@/hooks/use-agents";
import { useMoveTicketStatus, useTickets } from "@/hooks/use-tickets";
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  TICKET_CATEGORIES,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/constants";
import { compareQueueTickets } from "@/lib/ticket-sort";
import { cn } from "@/lib/utils";

type TicketAssigneeFilter =
  | "queue"
  | "all"
  | "mine"
  | "unassigned"
  | `agent:${number}`;

export default function TicketsPage() {
  const { canCreateTicket, user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<TicketStatus | "all">(
    "all",
  );
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | "all">(
    "all",
  );
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | "all">(
    "all",
  );
  const [search, setSearch] = useState("");
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [assigneeFilter, setAssigneeFilter] = useState<TicketAssigneeFilter>(
    user?.role === "agent" ? "queue" : "all",
  );

  const { data: tickets, isPending, isError, error, refetch } = useTickets(
    {
      ...(statusFilter === "all" ? {} : { status: statusFilter }),
      ...(priorityFilter === "all" ? {} : { priority: priorityFilter }),
      ...(categoryFilter === "all" ? {} : { category: categoryFilter }),
    },
  );
  const { data: agents } = useAgents();
  const moveTicketStatus = useMoveTicketStatus();
  const [draggedTicketId, setDraggedTicketId] = useState<number | null>(null);
  const [activeDropStatus, setActiveDropStatus] =
    useState<TicketStatus | null>(null);
  const [collapsedStatuses, setCollapsedStatuses] = useState<
    Record<TicketStatus, boolean>
  >({
    open: true,
    in_progress: true,
    resolved: true,
    closed: true,
  });

  const peopleOptions = useMemo(() => {
    const currentUserId = user?.id ?? null;
    return (agents ?? [])
      .filter((agent) => agent.id !== currentUserId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [agents, user?.id]);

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
      const matchesAssignee = (() => {
        if (assigneeFilter === "all") {
          return true;
        }

        if (!user) {
          return true;
        }

        if (assigneeFilter === "queue") {
          return ticket.assigneeId === null || ticket.assigneeId === user.id;
        }

        if (assigneeFilter === "mine") {
          return ticket.assigneeId === user.id;
        }

        if (assigneeFilter === "unassigned") {
          return ticket.assigneeId === null;
        }

        return ticket.assigneeId === Number(assigneeFilter.split(":")[1]);
      })();

      if (!matchesAssignee) {
        return;
      }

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

    if (assigneeFilter === "queue" && user) {
      (Object.keys(grouped) as TicketStatus[]).forEach((status) => {
        grouped[status].sort((left, right) =>
          compareQueueTickets(left, right, user.id),
        );
      });
    }

    return grouped;
  }, [tickets, search, assigneeFilter, user]);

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

  function toggleMobileStatus(status: TicketStatus) {
    setCollapsedStatuses((current) => ({
      ...current,
      [status]: !current[status],
    }));
  }

  return (
    <div className="space-y-5.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-[21px] font-semibold tracking-tight">Tickets</h1>
        {canCreateTicket && (
          <UiButton
            onClick={() => setShowNewTicket(true)}
            className="w-full sm:w-auto"
          >
            <Plus className="size-4" aria-hidden />
            New Ticket
          </UiButton>
        )}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        <Dropdown
          value={statusFilter}
          onValueChange={(value) =>
            setStatusFilter(value as TicketStatus | "all")
          }
          ariaLabel="Filter by status"
          placeholder="All statuses"
          options={[
            { value: "all", label: "All" },
            ...TICKET_STATUSES.map((status) => ({
              value: status,
              label: STATUS_LABELS[status],
            })),
          ]}
        />

        <Dropdown
          value={priorityFilter}
          onValueChange={(value) =>
            setPriorityFilter(value as TicketPriority | "all")
          }
          ariaLabel="Filter by priority"
          placeholder="All"
          options={[
            { value: "all", label: "All" },
            ...[...TICKET_PRIORITIES].reverse().map((priority) => ({
              value: priority,
              label: PRIORITY_LABELS[priority],
            })),
          ]}
        />

        <Dropdown
          value={assigneeFilter}
          onValueChange={(value) =>
            setAssigneeFilter(value as TicketAssigneeFilter)
          }
          ariaLabel="Filter by assignee"
          placeholder="All tickets"
          options={
            [
              {
                label: "Quick filters",
                options: [
                  { value: "queue", label: "My tickets + unassigned" },
                  { value: "all", label: "All tickets" },
                  { value: "mine", label: "My tickets" },
                  { value: "unassigned", label: "Unassigned" },
                ],
              },
              {
                label: "People",
                options: peopleOptions.map((agent) => ({
                  value: `agent:${agent.id}`,
                  label: agent.name,
                })),
              },
            ] satisfies DropdownGroup[]
          }
        />

        <SearchField
          type="text"
          placeholder="Search tickets..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          containerClassName="w-full sm:col-span-2 xl:col-span-1"
          className="h-9 bg-card text-[13px]"
        />
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <span className="text-[12px] font-medium text-muted-foreground">
          Category
        </span>
        <div className="flex flex-wrap gap-2">
          <FilterChip
            active={categoryFilter === "all"}
            onClick={() => setCategoryFilter("all")}
          >
            All categories
          </FilterChip>
          {TICKET_CATEGORIES.map((category) => (
            <FilterChip
              key={category}
              active={categoryFilter === category}
              onClick={() => setCategoryFilter(category)}
              colorClassName={CATEGORY_COLORS[category]}
            >
              {CATEGORY_LABELS[category]}
            </FilterChip>
          ))}
        </div>
      </div>

      {isError && (
        <QueryErrorAlert
          title="Failed to load tickets"
          message={error.message}
          onRetry={() => refetch()}
        />
      )}

      {isPending ? (
        <div className="grid grid-cols-1 gap-3.5 lg:flex lg:items-start lg:flex-nowrap lg:overflow-x-auto lg:pb-2">
          {TICKET_STATUSES.map((status) => (
            <div
              key={status}
              className="rounded-[14px] border border-border bg-surface p-3 lg:min-w-65 lg:flex-1 lg:max-w-80"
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
        <div className="grid grid-cols-1 gap-3.5 lg:flex lg:items-start lg:flex-nowrap lg:overflow-x-auto lg:pb-2">
          {TICKET_STATUSES.map((status) => {
            const columnTickets = ticketsByStatus[status];
            return (
              <section
                key={status}
                aria-label={STATUS_LABELS[status]}
                className={cn(
                  "overflow-hidden rounded-[14px] border border-border bg-surface p-3 transition-colors lg:min-w-65 lg:flex-1 lg:max-w-80",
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
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-0 py-2 text-left lg:cursor-default"
                  onClick={() => toggleMobileStatus(status)}
                  aria-expanded={!collapsedStatuses[status]}
                >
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
                  <ChevronDown
                    className={cn(
                      "size-3.5 text-faint transition-transform lg:hidden",
                      collapsedStatuses[status] ? "rotate-0" : "rotate-180",
                    )}
                    aria-hidden
                  />
                </button>

                <div
                  className={cn(
                    "flex flex-col gap-2 pt-3 lg:pt-0",
                    collapsedStatuses[status] && "hidden lg:flex",
                  )}
                >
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
