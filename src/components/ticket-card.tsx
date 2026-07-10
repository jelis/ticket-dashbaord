"use client";

import Link from "next/link";

import { PRIORITY_DOT_CLASSES } from "@/components/priority-badge";
import { avatarColor, initials } from "@/lib/avatar";
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  type TicketCategory,
} from "@/lib/constants";
import { type Ticket } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TicketCardProps {
  ticket: Ticket;
  draggable?: boolean;
  isDragging?: boolean;
  onDragStart?: (ticketId: number) => void;
  onDragEnd?: () => void;
}

export function ticketCode(id: number): string {
  return `TK-${String(id).padStart(3, "0")}`;
}

function resolveCategoryColor(category: string): string {
  if (category in CATEGORY_COLORS) {
    return CATEGORY_COLORS[category as TicketCategory];
  }

  const categoryEntry = Object.entries(CATEGORY_LABELS).find(
    ([, label]) => label === category,
  );

  return categoryEntry
    ? CATEGORY_COLORS[categoryEntry[0] as TicketCategory]
    : "bg-slate-500";
}

export function TicketCard({
  ticket,
  draggable = false,
  isDragging = false,
  onDragStart,
  onDragEnd,
}: TicketCardProps) {
  const categoryClass = resolveCategoryColor(ticket.category);

  return (
    <Link href={`/tickets/${ticket.id}`} className="block">
      <div
        draggable={draggable}
        onDragStart={(event) => {
          if (!draggable) {
            return;
          }
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", String(ticket.id));
          onDragStart?.(ticket.id);
        }}
        onDragEnd={() => {
          if (!draggable) {
            return;
          }
          onDragEnd?.();
        }}
        className={cn(
          "rounded-lg border border-border bg-card px-3.25 pt-3 pb-2.75 transition-all hover:-translate-y-0.5 hover:border-violet-600 hover:shadow-[0_6px_18px_rgba(0,0,0,0.18)]",
          draggable && "cursor-grab active:cursor-grabbing",
          isDragging && "opacity-60 ring-2 ring-violet-500/60",
        )}
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div
            className={cn("h-1 w-8.5 rounded-[3px]", categoryClass)}
            aria-hidden
          />
          {ticket.suggestedForMe && (
            <span
              className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[9.5px] font-medium tracking-wide text-emerald-700 uppercase dark:text-emerald-300"
              title="You resolved a similar ticket — you could take this one over"
            >
              Suggested
            </span>
          )}
        </div>
        <p className="mb-2.5 line-clamp-2 text-[13px] leading-[1.4] font-medium">
          {ticket.title}
        </p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span
              className="flex size-4.5 shrink-0 items-center justify-center rounded-md text-[8.5px] font-semibold text-white"
              style={{
                background: ticket.assignee
                  ? avatarColor(ticket.assignee.id)
                  : "#71717a",
              }}
              title={ticket.assignee?.name ?? "Unassigned"}
            >
              {ticket.assignee ? initials(ticket.assignee.name) : "?"}
            </span>
            <span className="font-mono text-[10.5px] text-subtle">
              {ticketCode(ticket.id)}
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <span
              className={cn(
                "size-1.5 rounded-full",
                PRIORITY_DOT_CLASSES[ticket.priority],
              )}
              aria-hidden
            />
            <span className="text-[10.5px] text-subtle">
              {PRIORITY_LABELS[ticket.priority]}
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}
