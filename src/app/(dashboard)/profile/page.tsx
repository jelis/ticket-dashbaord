"use client";

import Link from "next/link";
import { useMemo } from "react";

import { useAuth } from "@/components/auth-provider";
import { PriorityBadge } from "@/components/priority-badge";
import { StatusBadge } from "@/components/status-badge";
import { ticketCode } from "@/components/ticket-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTickets } from "@/hooks/use-tickets";
import { avatarColor, initials } from "@/lib/avatar";
import { formatDate } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/roles";

/**
 * Personal overview: the signed-in user's account details plus the
 * tickets currently assigned to them. This is the only place the
 * agent role sees people data — and only their own.
 */
export default function ProfilePage() {
  const { user } = useAuth();
  const ticketsQuery = useTickets({});

  const myTickets = useMemo(
    () =>
      (ticketsQuery.data ?? []).filter(
        (ticket) => ticket.assigneeId === user?.id,
      ),
    [ticketsQuery.data, user?.id],
  );

  const stats = useMemo(() => {
    const open = myTickets.filter(
      (ticket) => ticket.status === "open" || ticket.status === "in_progress",
    ).length;
    return { open, done: myTickets.length - open, total: myTickets.length };
  }, [myTickets]);

  if (!user) {
    return null;
  }

  const isSuperAdmin = user.role === "super_admin";

  return (
    <div className="mx-auto max-w-3xl space-y-5.5">
      <h1 className="text-[21px] font-semibold tracking-tight">Profile</h1>

      <div className="flex items-center gap-4 rounded-[14px] border border-border bg-card p-5">
        <span
          className="flex size-14 shrink-0 items-center justify-center rounded-[14px] text-lg font-semibold text-white"
          style={{ background: avatarColor(user.id) }}
          aria-hidden
        >
          {initials(user.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[16px] font-semibold">{user.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {user.email}
          </p>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            {ROLE_LABELS[user.role]}
            {user.tenantName !== null && <> · {user.tenantName}</>}
            {isSuperAdmin && <> · All organizations</>}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            { label: "Assigned tickets", value: stats.total },
            { label: "Open", value: stats.open },
            { label: "Resolved or closed", value: stats.done },
          ] as const
        ).map((item) => (
          <div
            key={item.label}
            className="rounded-[14px] border border-border bg-card p-4"
          >
            <p className="text-[12.5px] font-medium text-muted-foreground">
              {item.label}
            </p>
            <p className="mt-2 font-mono text-[26px] font-semibold leading-none">
              {ticketsQuery.data ? item.value : "—"}
            </p>
          </div>
        ))}
      </div>

      <section>
        <h2 className="mb-2.5 text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">
          My tickets
        </h2>
        {ticketsQuery.isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full rounded-[14px]" />
            ))}
          </div>
        ) : myTickets.length === 0 ? (
          <div className="rounded-[14px] border border-dashed border-border p-8 text-center">
            <p className="text-sm text-muted-foreground">
              No tickets are assigned to you
              {isSuperAdmin && " in this organization"}.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[14px] border border-border bg-card">
            {myTickets.map((ticket, index) => (
              <Link
                key={ticket.id}
                href={`/tickets/${ticket.id}`}
                className={
                  "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50" +
                  (index > 0 ? " border-t border-border" : "")
                }
              >
                <span className="w-18 shrink-0 font-mono text-xs text-muted-foreground">
                  {ticketCode(ticket.id)}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">
                  {ticket.title}
                </span>
                <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">
                  {formatDate(ticket.createdAt)}
                </span>
                <PriorityBadge priority={ticket.priority} />
                <StatusBadge status={ticket.status} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
