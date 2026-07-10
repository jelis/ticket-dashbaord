"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";

import { useAuth } from "@/components/auth-provider";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Avatar,
  MeterBar,
  Panel,
  QueryErrorAlert,
  StatCard,
} from "@/components/uikit";
import { useAgents } from "@/hooks/use-agents";
import { useTickets } from "@/hooks/use-tickets";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  TICKET_CATEGORIES,
  TICKET_STATUSES,
  STATUS_LABELS,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/constants";
import type { AgentDTO, TicketListItemDTO } from "@/lib/types";

const STATUS_COLORS: Record<TicketStatus, string> = {
  open: "#3b82f6",
  in_progress: "#f59e0b",
  resolved: "#10b981",
  closed: "#71717a",
};

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  urgent: "#ef4444",
  high: "#f97316",
  medium: "#f5b400",
  low: "#64748b",
};

const CATEGORY_COLORS: Record<TicketCategory, string> = {
  "Software Bug": "#ef4444",
  "Update Issue": "#eab308",
  "User Access": "#a855f7",
  "Network": "#3b82f6",
  "Hardware Integration": "#f97316",
};

const PRIORITY_ORDER: TicketPriority[] = ["urgent", "high", "medium", "low"];
const ACTIVE_STATUSES: TicketStatus[] = ["open", "in_progress"];
const DONE_STATUSES: TicketStatus[] = ["resolved", "closed"];

interface CountRow<T extends string> {
  key: T;
  label: string;
  count: number;
  percent: number;
  color: string;
}

interface AgentWorkload {
  agent: AgentDTO;
  open: number;
  resolved: number;
  total: number;
}

function percent(count: number, total: number): number {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

function countBy<T extends string>(
  keys: readonly T[],
  getLabel: (key: T) => string,
  getColor: (key: T) => string,
  total: number,
  getCount: (key: T) => number,
): CountRow<T>[] {
  return keys.map((key) => {
    const count = getCount(key);
    return {
      key,
      label: getLabel(key),
      count,
      percent: percent(count, total),
      color: getColor(key),
    };
  });
}

const DONUT_R = 52;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_R;

interface DonutSegment {
  key: string;
  color: string;
  dashArray: string;
  dashOffset: number;
}

/**
 * Stroke-circle segments: exact fractions of the circumference, so there
 * is no rounding drift and no hole to mask (the center stays transparent,
 * which keeps the panel background visible in both themes).
 */
function buildDonutSegments(rows: CountRow<TicketPriority>[]): DonutSegment[] {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (total === 0) {
    return [];
  }
  let cumulative = 0;
  return rows
    .filter((row) => row.count > 0)
    .map((row) => {
      const length = (row.count / total) * DONUT_CIRCUMFERENCE;
      const segment = {
        key: row.key,
        color: row.color,
        dashArray: `${length.toFixed(2)} ${(DONUT_CIRCUMFERENCE - length).toFixed(2)}`,
        dashOffset: -cumulative,
      };
      cumulative += length;
      return segment;
    });
}

function StatusVolume({ rows }: { rows: CountRow<TicketStatus>[] }) {
  return (
    <div className="mt-5 space-y-5">
      {rows.map((row) => (
        <MeterBar
          key={row.key}
          label={row.label}
          valueText={`${row.count} · ${row.percent}%`}
          widthPercent={row.percent}
          color={row.color}
        />
      ))}
    </div>
  );
}

function PriorityDonut({ rows }: { rows: CountRow<TicketPriority>[] }) {
  const segments = buildDonutSegments(rows);

  return (
    <div className="mt-8 grid items-center gap-8 sm:grid-cols-[minmax(150px,200px)_1fr]">
      <svg
        viewBox="0 0 130 130"
        className="mx-auto size-36 -rotate-90"
        role="img"
        aria-label="Tickets by priority"
      >
        <circle
          cx="65"
          cy="65"
          r={DONUT_R}
          fill="none"
          className="stroke-muted"
          strokeWidth="18"
        />
        {segments.map((segment) => (
          <circle
            key={segment.key}
            cx="65"
            cy="65"
            r={DONUT_R}
            fill="none"
            stroke={segment.color}
            strokeWidth="18"
            strokeDasharray={segment.dashArray}
            strokeDashoffset={segment.dashOffset}
          />
        ))}
      </svg>
      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.key} className="grid grid-cols-[auto_1fr_auto] items-center gap-2.5">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: row.color }}
              aria-hidden
            />
            <span className="text-[13.5px] font-medium text-subtle">
              {row.label}
            </span>
            <span className="font-mono text-[13.5px] text-muted-foreground">
              {row.count} · {row.percent}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CommonIssues({ rows }: { rows: CountRow<TicketCategory>[] }) {
  const max = Math.max(1, ...rows.map((row) => row.count));

  return (
    <div className="mt-5 space-y-4.5">
      {rows.map((row) => (
        <MeterBar
          key={row.key}
          label={row.label}
          valueText={`${row.count} · ${row.percent}%`}
          widthPercent={(row.count / max) * 100}
          color={row.color}
          showTrack={false}
        />
      ))}
    </div>
  );
}

function AgentWorkloadList({ rows }: { rows: AgentWorkload[] }) {
  return (
    <div className="mt-5 space-y-5">
      {rows.map((row) => {
        const openWidth = row.total > 0 ? (row.open / row.total) * 100 : 0;
        const resolvedWidth =
          row.total > 0 ? (row.resolved / row.total) * 100 : 0;

        return (
          <div key={row.agent.id}>
            <div className="mb-2.5 flex items-center gap-2.5">
              <Avatar id={row.agent.id} name={row.agent.name} size="sm" />
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
                {row.agent.name}
              </span>
              <span className="font-mono text-[13.5px] text-muted-foreground">
                {row.total} total
              </span>
            </div>
            <div className="flex h-2.5 gap-1 overflow-hidden rounded-full">
              <div
                className="rounded-full bg-amber-500"
                style={{ width: `${openWidth}%` }}
              />
              <div
                className="rounded-full bg-emerald-500"
                style={{ width: `${resolvedWidth}%` }}
              />
              {row.total === 0 && <div className="w-full rounded-full bg-muted" />}
            </div>
            <div className="mt-1.5 flex gap-5 text-[12.5px] text-muted-foreground">
              <span>• {row.open} open</span>
              <span>• {row.resolved} resolved</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function buildAnalytics(tickets: TicketListItemDTO[], agents: AgentDTO[]) {
  const total = tickets.length;
  const openBacklog = tickets.filter((ticket) =>
    ACTIVE_STATUSES.includes(ticket.status),
  ).length;
  const resolvedTotal = tickets.filter((ticket) =>
    DONE_STATUSES.includes(ticket.status),
  ).length;
  const urgentOpen = tickets.filter(
    (ticket) =>
      ticket.priority === "urgent" && ACTIVE_STATUSES.includes(ticket.status),
  ).length;

  const statusRows = countBy(
    TICKET_STATUSES,
    (status) => STATUS_LABELS[status],
    (status) => STATUS_COLORS[status],
    total,
    (status) => tickets.filter((ticket) => ticket.status === status).length,
  );

  const priorityRows = countBy(
    PRIORITY_ORDER,
    (priority) => PRIORITY_LABELS[priority],
    (priority) => PRIORITY_COLORS[priority],
    total,
    (priority) =>
      tickets.filter((ticket) => ticket.priority === priority).length,
  );

  const issueRows = countBy(
    TICKET_CATEGORIES,
    (category) => CATEGORY_LABELS[category],
    (category) => CATEGORY_COLORS[category],
    total,
    (category) =>
      tickets.filter((ticket) => ticket.category === category).length,
  )
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const agentRows = agents
    .map((agent) => {
      const assigned = tickets.filter((ticket) => ticket.assigneeId === agent.id);
      return {
        agent,
        open: assigned.filter((ticket) => ACTIVE_STATUSES.includes(ticket.status))
          .length,
        resolved: assigned.filter((ticket) => DONE_STATUSES.includes(ticket.status))
          .length,
        total: assigned.length,
      };
    })
    .sort((a, b) => b.total - a.total || a.agent.name.localeCompare(b.agent.name))
    .slice(0, 5);

  return {
    stats: [
      { label: "Total Tickets", value: String(total) },
      { label: "Open Backlog", value: String(openBacklog) },
      {
        label: "Resolution Rate",
        value: `${percent(resolvedTotal, total)}%`,
      },
      { label: "Urgent Open", value: String(urgentOpen) },
    ],
    statusRows,
    priorityRows,
    issueRows,
    agentRows,
  };
}

export default function AnalyticsPage() {
  const { canManage } = useAuth();
  const router = useRouter();

  // Analytics is a management view; agents are sent to their profile.
  useEffect(() => {
    if (!canManage) {
      router.replace("/profile");
    }
  }, [canManage, router]);

  const ticketsQuery = useTickets({});
  const agentsQuery = useAgents();

  const isPending = ticketsQuery.isPending || agentsQuery.isPending;
  const isError = ticketsQuery.isError || agentsQuery.isError;
  const errorMessage =
    ticketsQuery.error?.message ??
    agentsQuery.error?.message ??
    "Could not load analytics data.";

  const analytics = useMemo(() => {
    if (!ticketsQuery.data || !agentsQuery.data) {
      return null;
    }
    return buildAnalytics(ticketsQuery.data, agentsQuery.data);
  }, [ticketsQuery.data, agentsQuery.data]);

  if (!canManage) {
    return null;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-[26px] font-semibold tracking-tight">Analytics</h1>

      {isError && (
        <QueryErrorAlert
          title="Failed to load analytics"
          message={errorMessage}
          onRetry={() => {
            ticketsQuery.refetch();
            agentsQuery.refetch();
          }}
        />
      )}

      {isPending || !analytics ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-24 rounded-[14px]" />
            ))}
          </div>
          <div className="grid gap-6 xl:grid-cols-[1.25fr_0.95fr]">
            <Skeleton className="h-72 rounded-[14px]" />
            <Skeleton className="h-72 rounded-[14px]" />
            <Skeleton className="h-96 rounded-[14px]" />
            <Skeleton className="h-96 rounded-[14px]" />
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {analytics.stats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.25fr_0.95fr]">
            <Panel title="Ticket Volume by Status">
              <StatusVolume rows={analytics.statusRows} />
            </Panel>

            <Panel title="Tickets by Priority">
              <PriorityDonut rows={analytics.priorityRows} />
            </Panel>

            <Panel title="Most Common Issues" className="min-h-96">
              {analytics.issueRows.length > 0 ? (
                <CommonIssues rows={analytics.issueRows} />
              ) : (
                <p className="mt-6 text-[13.5px] text-muted-foreground">
                  No issues yet.
                </p>
              )}
            </Panel>

            <Panel title="Agent Workload" className="min-h-96">
              {analytics.agentRows.length > 0 ? (
                <AgentWorkloadList rows={analytics.agentRows} />
              ) : (
                <p className="mt-6 text-[13.5px] text-muted-foreground">
                  No agents yet.
                </p>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
