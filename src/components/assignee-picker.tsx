"use client";

import { ChevronDown, Check, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ANONYMOUS_AVATAR_COLOR, avatarColor, initials } from "@/lib/avatar";
import type { AgentSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AssigneePickerProps {
  agents: AgentSummary[];
  value: number | null;
  onChange: (agentId: number | null) => void;
  isPending?: boolean;
  suggestedAgentId?: number | null;
  currentUserId?: number | null;
}

function sortAgents(
  agents: AgentSummary[],
  value: number | null,
  suggestedAgentId: number | null | undefined,
) {
  return [...agents].sort((left, right) => {
    const leftPriority = left.id === suggestedAgentId ? 0 : left.id === value ? 1 : 2;
    const rightPriority = right.id === suggestedAgentId ? 0 : right.id === value ? 1 : 2;

    if (leftPriority !== rightPriority) {
      return leftPriority - rightPriority;
    }

    return left.name.localeCompare(right.name);
  });
}

export function AssigneePicker({
  agents,
  value,
  onChange,
  isPending = false,
  suggestedAgentId,
  currentUserId,
}: AssigneePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const selectedAgent = agents.find((agent) => agent.id === value) ?? null;

  const filteredAgents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const ordered = sortAgents(agents, value, suggestedAgentId);

    if (!normalizedQuery) {
      return ordered.slice(0, 3);
    }

    return ordered
      .filter((agent) => {
        const searchable = `${agent.name} ${agent.email}`.toLowerCase();
        return searchable.includes(normalizedQuery);
      })
      .slice(0, 3);
  }, [agents, query, suggestedAgentId, value]);

  const selectedIsSuggested = selectedAgent?.id === suggestedAgentId;
  const selectedIsMe = selectedAgent?.id === currentUserId;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        disabled={isPending}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-[14px] border border-border bg-card px-3 py-2.5 text-left transition-colors hover:border-ring/60 disabled:pointer-events-none disabled:opacity-60",
          open && "border-ring/60",
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-[10px] text-[11px] font-semibold text-white"
            style={{
              background: selectedAgent
                ? avatarColor(selectedAgent.id)
                : ANONYMOUS_AVATAR_COLOR,
            }}
            aria-hidden
          >
            {selectedAgent ? initials(selectedAgent.name) : "—"}
          </span>
          <span className="min-w-0 truncate text-[13px] text-subtle">
            {selectedAgent?.name ?? "Unassigned"}
          </span>
          {selectedIsMe && (
            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              Me
            </span>
          )}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-2 w-full rounded-[16px] border border-border bg-popover p-3 shadow-[0_18px_40px_rgba(0,0,0,0.12)]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search assignees"
              className="h-9 w-full rounded-[12px] border border-input bg-background pl-8 pr-3 text-[13px] outline-none placeholder:text-muted-foreground focus:border-ring/60"
            />
          </div>

          <div className="mt-3 flex flex-col gap-2" role="listbox" aria-label="Assignee suggestions">
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setOpen(false);
                setQuery("");
              }}
              disabled={isPending}
              className={cn(
                "flex items-center gap-2.5 rounded-[12px] border px-3 py-2.25 text-left transition-colors disabled:pointer-events-none",
                value === null
                  ? "border-violet-600/40 bg-violet-600/6"
                  : "border-border hover:border-ring/60 hover:bg-muted/40",
              )}
            >
              <span
                className="flex size-7 shrink-0 items-center justify-center rounded-[9px] text-[10px] font-semibold text-white"
                style={{ background: ANONYMOUS_AVATAR_COLOR }}
                aria-hidden
              >
                —
              </span>
              <span className="truncate text-[13px] text-subtle">Unassigned</span>
              {value === null && <Check className="ml-auto size-4 text-violet-600" aria-hidden />}
            </button>

            {filteredAgents.map((agent) => {
              const selected = agent.id === value;
              const suggested = agent.id === suggestedAgentId;
              const me = agent.id === currentUserId;

              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => {
                    onChange(agent.id);
                    setOpen(false);
                    setQuery("");
                  }}
                  disabled={isPending}
                  className={cn(
                    "flex items-center gap-2.5 rounded-[12px] border px-3 py-2.25 text-left transition-colors disabled:pointer-events-none",
                    selected
                      ? "border-violet-600/40 bg-violet-600/6"
                      : "border-border hover:border-ring/60 hover:bg-muted/40",
                  )}
                >
                  <span
                    className="flex size-7 shrink-0 items-center justify-center rounded-[9px] text-[10px] font-semibold text-white"
                    style={{ background: avatarColor(agent.id) }}
                    aria-hidden
                  >
                    {initials(agent.name)}
                  </span>
                  <span className="min-w-0 truncate text-[13px] text-subtle">
                    {agent.name}
                  </span>
                  {me && (
                    <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      Me
                    </span>
                  )}
                  {suggested && !selected && (
                    <span className="ml-auto rounded-full border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      Suggested
                    </span>
                  )}
                  {selected && <Check className="ml-auto size-4 text-violet-600" aria-hidden />}
                </button>
              );
            })}

            {filteredAgents.length === 0 && (
              <p className="px-1.5 py-2 text-[12px] text-muted-foreground">
                No matching assignees.
              </p>
            )}
          </div>
        </div>
      )}
      {selectedIsSuggested && (
        <p className="mt-2 text-[11.5px] text-emerald-700 dark:text-emerald-300">
          Suggested from a related resolved ticket.
        </p>
      )}
    </div>
  );
}