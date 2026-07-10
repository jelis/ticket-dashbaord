"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Trash2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { useAuth } from "@/components/auth-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Avatar,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
  QueryErrorAlert,
  SearchField,
  StatCard,
  TextField,
  UiButton,
  type PillTone,
} from "@/components/uikit";
import {
  useAgents,
  useCreateAgent,
  useDeleteAgent,
  useUpdateAgent,
} from "@/hooks/use-agents";
import { useTickets } from "@/hooks/use-tickets";
import { formatDateTime } from "@/lib/format";
import type { AgentDTO } from "@/lib/types";
import {
  createAgentSchema,
  updateAgentSchema,
  type CreateAgentInput,
  type UpdateAgentInput,
} from "@/lib/validations/agent";

interface AgentStats {
  open: number;
  resolved: number;
  total: number;
}

type AgentWorkload = "active" | "caught_up" | "unassigned";
type AgentFilter = "all" | AgentWorkload;

interface AgentRow {
  agent: AgentDTO;
  stats: AgentStats;
  workload: AgentWorkload;
}

const EMPTY_STATS: AgentStats = { open: 0, resolved: 0, total: 0 };

const AGENT_FILTERS: Array<{
  value: AgentFilter;
  label: string;
  description: string;
}> = [
  { value: "all", label: "All agents", description: "Every support agent" },
  { value: "active", label: "Active", description: "Has open tickets" },
  { value: "caught_up", label: "Caught up", description: "No open tickets" },
  {
    value: "unassigned",
    label: "Unassigned",
    description: "No tickets yet",
  },
];

const WORKLOAD_TONES: Record<AgentWorkload, PillTone> = {
  active: "amber",
  caught_up: "emerald",
  unassigned: "slate",
};

const WORKLOAD_LABELS: Record<AgentWorkload, string> = {
  active: "Active",
  caught_up: "Caught up",
  unassigned: "Unassigned",
};

function getWorkload(stats: AgentStats): AgentWorkload {
  if (stats.total === 0) {
    return "unassigned";
  }

  if (stats.open > 0) {
    return "active";
  }

  return "caught_up";
}

export default function AgentsPage() {
  const { canManage } = useAuth();
  const router = useRouter();

  // Agents cannot see the team overview; send them to their profile.
  useEffect(() => {
    if (!canManage) {
      router.replace("/profile");
    }
  }, [canManage, router]);

  const { data: agents, isPending: isAgentsPending, isError, error, refetch } =
    useAgents();
  const { data: tickets, isPending: isTicketsPending } = useTickets({});
  const createAgent = useCreateAgent();
  const updateAgent = useUpdateAgent();
  const deleteAgent = useDeleteAgent();
  const [showAddAgent, setShowAddAgent] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentDTO | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<AgentFilter>("all");

  const statsByAgent = useMemo(() => {
    const stats = new Map<number, AgentStats>();
    tickets?.forEach((ticket) => {
      if (ticket.assigneeId === null) {
        return;
      }
      const entry = stats.get(ticket.assigneeId) ?? { ...EMPTY_STATS };
      entry.total += 1;
      if (ticket.status === "open" || ticket.status === "in_progress") {
        entry.open += 1;
      } else {
        entry.resolved += 1;
      }
      stats.set(ticket.assigneeId, entry);
    });
    return stats;
  }, [tickets]);

  const agentRows = useMemo<AgentRow[]>(() => {
    if (!agents) {
      return [];
    }

    return agents
      .map((agent) => {
        const stats = statsByAgent.get(agent.id) ?? EMPTY_STATS;
        return {
          agent,
          stats,
          workload: getWorkload(stats),
        };
      })
      .sort(
        (a, b) =>
          b.stats.open - a.stats.open ||
          b.stats.total - a.stats.total ||
          a.agent.name.localeCompare(b.agent.name),
      );
  }, [agents, statsByAgent]);

  const filteredAgents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return agentRows.filter((row) => {
      if (filter !== "all" && row.workload !== filter) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        row.agent.name.toLowerCase().includes(query) ||
        row.agent.email.toLowerCase().includes(query)
      );
    });
  }, [agentRows, filter, search]);

  const counts = useMemo(
    () => ({
      total: agentRows.length,
      active: agentRows.filter((row) => row.workload === "active").length,
      caughtUp: agentRows.filter((row) => row.workload === "caught_up").length,
      unassigned: agentRows.filter((row) => row.workload === "unassigned").length,
    }),
    [agentRows],
  );

  const activeFilters = search.length > 0 || filter !== "all";

  const form = useForm<CreateAgentInput>({
    resolver: zodResolver(createAgentSchema),
    defaultValues: { name: "", email: "" },
  });

  const editForm = useForm<UpdateAgentInput>({
    resolver: zodResolver(updateAgentSchema),
    defaultValues: { name: "", email: "" },
  });

  function closeAddAgent() {
    // Keep the dialog open while the request is in flight so a stray
    // backdrop click or Escape can't discard it mid-submit.
    if (createAgent.isPending) {
      return;
    }
    form.reset();
    setShowAddAgent(false);
  }

  function onSubmit(input: CreateAgentInput) {
    createAgent.mutate(input, {
      onSuccess: () => {
        form.reset();
        setShowAddAgent(false);
      },
    });
  }

  function openEditAgent(agent: AgentDTO) {
    editForm.reset({ name: agent.name, email: agent.email });
    setEditingAgent(agent);
  }

  function closeEditAgent() {
    if (updateAgent.isPending) {
      return;
    }
    editForm.reset();
    setEditingAgent(null);
  }

  function onEditSubmit(input: UpdateAgentInput) {
    if (!editingAgent) {
      return;
    }
    updateAgent.mutate(
      { id: editingAgent.id, input },
      {
        onSuccess: () => {
          editForm.reset();
          setEditingAgent(null);
        },
      },
    );
  }

  if (!canManage) {
    return null;
  }

  return (
    <div className="space-y-5.5">
      <PageHeader
        title="Agents"
        description="Search by name or email, then narrow the list to active, caught-up, or unassigned agents."
        actions={
          <UiButton onClick={() => setShowAddAgent(true)}>
            <UserPlus className="size-4" aria-hidden />
            Add Agent
          </UiButton>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {AGENT_FILTERS.map((item) => {
          const count =
            item.value === "all"
              ? counts.total
              : item.value === "active"
                ? counts.active
                : item.value === "caught_up"
                  ? counts.caughtUp
                  : counts.unassigned;

          return (
            <StatCard
              key={item.value}
              label={item.label}
              value={count}
              description={item.description}
              selected={filter === item.value}
              onClick={() => setFilter(item.value)}
            />
          );
        })}
      </div>

      <Panel padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchField
            containerClassName="flex-1"
            type="text"
            placeholder="Search agents by name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-9 bg-background text-[13px]"
          />
          <div className="flex items-center justify-between gap-3 lg:justify-end">
            <p className="text-xs text-muted-foreground">
              Showing {filteredAgents.length} of {counts.total}
            </p>
            {activeFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        </div>
      </Panel>

      {isAgentsPending || isTicketsPending ? (
        <Panel padding="sm">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-[14px]" />
            ))}
          </div>
          <div className="mt-4 space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-[14px]" />
            ))}
          </div>
        </Panel>
      ) : isError ? (
        <QueryErrorAlert
          title="Failed to load agents"
          message={error.message}
          onRetry={() => refetch()}
        />
      ) : filteredAgents.length === 0 ? (
        <EmptyState
          title="No matching agents"
          description="Try a different search term or clear the workload filter."
        />
      ) : (
        <div className="rounded-[14px] border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[34%]">Agent</TableHead>
                <TableHead>Workload</TableHead>
                <TableHead className="text-right">Open</TableHead>
                <TableHead className="text-right">Resolved</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAgents.map(({ agent, stats, workload }) => (
                <TableRow key={agent.id}>
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar id={agent.id} name={agent.name} size="md" />
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 truncate text-[14.5px] font-semibold">
                          {agent.name}
                          {agent.role === "admin" && (
                            <Badge
                              variant="outline"
                              className="border-amber-500/25 bg-amber-500/10 px-1.5 py-0 text-[10px] text-amber-700 dark:text-amber-300"
                            >
                              Admin
                            </Badge>
                          )}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {agent.email}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Pill tone={WORKLOAD_TONES[workload]} bordered>
                      {WORKLOAD_LABELS[workload]}
                    </Pill>
                  </TableCell>
                  <TableCell className="text-right font-mono text-[15px] font-semibold">
                    {tickets ? stats.open : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-[15px] font-semibold">
                    {tickets ? stats.resolved : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-[15px] font-semibold">
                    {tickets ? stats.total : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDateTime(agent.updatedAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${agent.name}`}
                        disabled={updateAgent.isPending}
                        className="text-faint hover:text-foreground"
                        onClick={() => openEditAgent(agent)}
                      >
                        <Pencil className="size-3.5" aria-hidden />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Delete ${agent.name}`}
                            disabled={deleteAgent.isPending}
                            className="text-faint hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Delete {agent.name}?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Their ticket assignments will be cleared.
                              Deletion is blocked if they are the requester of
                              existing tickets.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteAgent.mutate(agent.id)}
                            >
                              Delete agent
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Modal
        open={showAddAgent}
        onClose={closeAddAgent}
        title="Add Agent"
        className="max-w-105"
      >
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <TextField
            id="agent-name"
            label="Name"
            placeholder="Jane Doe"
            autoFocus
            error={form.formState.errors.name?.message}
            disabled={createAgent.isPending}
            {...form.register("name")}
          />
          <TextField
            id="agent-email"
            label="Email"
            type="email"
            placeholder="jane@company.com"
            error={form.formState.errors.email?.message}
            disabled={createAgent.isPending}
            {...form.register("email")}
          />
          <div className="mt-2 flex justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={closeAddAgent}
              disabled={createAgent.isPending}
              className="h-9.5 px-4 text-[13.5px]"
            >
              Cancel
            </Button>
            <UiButton
              type="submit"
              loading={createAgent.isPending}
              className="text-[13.5px]"
            >
              Add Agent
            </UiButton>
          </div>
        </form>
      </Modal>

      <Modal
        open={editingAgent !== null}
        onClose={closeEditAgent}
        title="Edit Agent"
        className="max-w-105"
      >
        <form
          onSubmit={editForm.handleSubmit(onEditSubmit)}
          className="flex flex-col gap-4"
        >
          <TextField
            id="edit-agent-name"
            label="Name"
            placeholder="Jane Doe"
            autoFocus
            error={editForm.formState.errors.name?.message}
            disabled={updateAgent.isPending}
            {...editForm.register("name")}
          />
          <TextField
            id="edit-agent-email"
            label="Email"
            type="email"
            placeholder="jane@company.com"
            error={editForm.formState.errors.email?.message}
            disabled={updateAgent.isPending}
            {...editForm.register("email")}
          />
          <div className="mt-2 flex justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={closeEditAgent}
              disabled={updateAgent.isPending}
              className="h-9.5 px-4 text-[13.5px]"
            >
              Cancel
            </Button>
            <UiButton
              type="submit"
              loading={updateAgent.isPending}
              className="text-[13.5px]"
            >
              Save Changes
            </UiButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
