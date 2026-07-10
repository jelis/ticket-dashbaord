"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useAgents, useCreateAgent, useDeleteAgent } from "@/hooks/use-agents";
import { useTickets } from "@/hooks/use-tickets";
import { avatarColor, initials } from "@/lib/avatar";
import {
  createAgentSchema,
  type CreateAgentInput,
} from "@/lib/validations/agent";

interface AgentStats {
  open: number;
  resolved: number;
  total: number;
}

const EMPTY_STATS: AgentStats = { open: 0, resolved: 0, total: 0 };

export default function AgentsPage() {
  const { data: agents, isPending, isError, error, refetch } = useAgents();
  const { data: tickets } = useTickets({});
  const createAgent = useCreateAgent();
  const deleteAgent = useDeleteAgent();
  const [showAddAgent, setShowAddAgent] = useState(false);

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

  const form = useForm<CreateAgentInput>({
    resolver: zodResolver(createAgentSchema),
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

  return (
    <div className="space-y-5.5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[21px] font-semibold tracking-tight">Agents</h1>
        <Button
          onClick={() => setShowAddAgent(true)}
          className="h-9.5 gap-1.5 bg-violet-600 px-4 text-sm text-white hover:bg-violet-500"
        >
          <UserPlus className="size-4" aria-hidden />
          Add Agent
        </Button>
      </div>

      {isPending && (
        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          data-testid="agents-skeleton"
        >
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-36 w-full rounded-[14px]" />
          ))}
        </div>
      )}

      {isError && (
        <Alert variant="destructive">
          <AlertTitle>Failed to load agents</AlertTitle>
          <AlertDescription className="flex items-center gap-3">
            {error.message}
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {agents && agents.length === 0 && (
        <div className="rounded-[14px] border border-dashed border-border p-10 text-center">
          <p className="font-medium">No agents yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your first agent to assign tickets.
          </p>
        </div>
      )}

      {agents && agents.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => {
            const stats = statsByAgent.get(agent.id) ?? EMPTY_STATS;
            return (
              <div
                key={agent.id}
                className="rounded-[14px] border border-border bg-card p-5"
              >
                <div className="mb-4.5 flex items-center gap-3">
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-[11px] text-sm font-semibold text-white"
                    style={{ background: avatarColor(agent.id) }}
                    aria-hidden
                  >
                    {initials(agent.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-semibold">
                      {agent.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {agent.email}
                    </p>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${agent.name}`}
                        disabled={deleteAgent.isPending}
                        className="shrink-0 text-faint hover:text-destructive"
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
                          Their ticket assignments will be cleared. Deletion is
                          blocked if they are the requester of existing
                          tickets.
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

                <div className="flex justify-between text-[12.5px]">
                  <div>
                    <p className="mb-0.75 text-muted-foreground">Open</p>
                    <p className="font-mono text-[17px] font-semibold">
                      {tickets ? stats.open : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="mb-0.75 text-muted-foreground">Resolved</p>
                    <p className="font-mono text-[17px] font-semibold">
                      {tickets ? stats.resolved : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="mb-0.75 text-muted-foreground">Total</p>
                    <p className="font-mono text-[17px] font-semibold">
                      {tickets ? stats.total : "—"}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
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
          <div>
            <label
              htmlFor="agent-name"
              className="mb-1.5 block text-xs font-medium text-subtle"
            >
              Name
            </label>
            <Input
              id="agent-name"
              placeholder="Jane Doe"
              autoFocus
              aria-invalid={form.formState.errors.name ? true : undefined}
              disabled={createAgent.isPending}
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="mt-1.25 text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="agent-email"
              className="mb-1.5 block text-xs font-medium text-subtle"
            >
              Email
            </label>
            <Input
              id="agent-email"
              type="email"
              placeholder="jane@company.com"
              aria-invalid={form.formState.errors.email ? true : undefined}
              disabled={createAgent.isPending}
              {...form.register("email")}
            />
            {form.formState.errors.email && (
              <p className="mt-1.25 text-xs text-destructive">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>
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
            <Button
              type="submit"
              disabled={createAgent.isPending}
              className="h-9.5 bg-violet-600 px-4 text-[13.5px] text-white hover:bg-violet-500"
            >
              {createAgent.isPending && (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              )}
              Add Agent
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
