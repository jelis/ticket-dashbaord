"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api, type ApiError } from "@/lib/api-client";
import { avatarColor, initials } from "@/lib/avatar";
import { ROLE_LABELS, type AgentRole } from "@/lib/roles";
import type { LoginUserDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

const ROLE_BADGE_STYLES: Record<AgentRole, string> = {
  super_admin:
    "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  admin:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  agent:
    "border-slate-500/25 bg-slate-500/10 text-slate-700 dark:text-slate-300",
};

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const usersQuery = useQuery({
    queryKey: ["auth", "users"],
    queryFn: api.auth.users,
  });

  const login = useMutation({
    mutationFn: (agentId: number) => api.auth.login(agentId),
    onSuccess: (user) => {
      // Drop everything cached for the previous session/user.
      queryClient.clear();
      toast.success(`Signed in as ${user.name}`);
      router.replace("/tickets");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });

  const groups = useMemo(() => {
    const byTenant = new Map<string, LoginUserDTO[]>();
    usersQuery.data?.forEach((user) => {
      const key = user.tenantName ?? "Platform";
      byTenant.set(key, [...(byTenant.get(key) ?? []), user]);
    });
    // Platform (super admin) group first, then tenants alphabetically.
    return [...byTenant.entries()].sort(([a], [b]) =>
      a === "Platform" ? -1 : b === "Platform" ? 1 : a.localeCompare(b),
    );
  }, [usersQuery.data]);

  return (
    <div className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-130">
        <div className="mb-7 flex flex-col items-center gap-2.5 text-center">
          <span
            className="size-9 rounded-[10px] bg-linear-to-br from-violet-600 to-indigo-500"
            aria-hidden
          />
          <div>
            <h1 className="text-[21px] font-semibold tracking-tight">
              Sign in to SupportDesk
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Demo mode: pick any account to explore its role — no password
              needed.
            </p>
          </div>
        </div>

        {usersQuery.isPending ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-[12px]" />
            ))}
          </div>
        ) : usersQuery.isError ? (
          <Alert variant="destructive">
            <AlertTitle>Failed to load accounts</AlertTitle>
            <AlertDescription className="flex items-center gap-3">
              {usersQuery.error.message}
              <Button
                size="sm"
                variant="outline"
                onClick={() => usersQuery.refetch()}
              >
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-6">
            {groups.map(([tenantName, users]) => (
              <section key={tenantName}>
                <h2 className="mb-2 px-1 text-[11.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {tenantName}
                </h2>
                {tenantName === "Platform" ? (
                  <div className="overflow-hidden rounded-[14px] border border-border bg-card">
                    {users.map((user, index) => (
                      <button
                        key={user.id}
                        type="button"
                        disabled={login.isPending}
                        onClick={() => login.mutate(user.id)}
                        className={cn(
                          "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors",
                          "hover:bg-violet-500/6 disabled:pointer-events-none disabled:opacity-60",
                          index > 0 && "border-t border-border",
                        )}
                      >
                        <span
                          className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-xs font-semibold text-white"
                          style={{ background: avatarColor(user.id) }}
                          aria-hidden
                        >
                          {initials(user.name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium">
                            {user.name}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {user.email}
                          </span>
                        </span>
                        {login.isPending && login.variables === user.id ? (
                          <Loader2
                            className="size-4 shrink-0 animate-spin text-muted-foreground"
                            aria-hidden
                          />
                        ) : (
                          <Badge
                            variant="outline"
                            className={cn(
                              "shrink-0 border px-2 py-0.5 text-[11px]",
                              ROLE_BADGE_STYLES[user.role],
                            )}
                          >
                            {ROLE_LABELS[user.role]}
                          </Badge>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {users.some((user) => user.role === "admin") ? (
                      <div className="overflow-hidden rounded-[14px] border border-violet-500/20 bg-violet-500/4">
                        {users
                          .filter((user) => user.role === "admin")
                          .map((user, index) => (
                            <button
                              key={user.id}
                              type="button"
                              disabled={login.isPending}
                              onClick={() => login.mutate(user.id)}
                              className={cn(
                                "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors",
                                "hover:bg-violet-500/8 disabled:pointer-events-none disabled:opacity-60",
                                index > 0 && "border-t border-violet-500/15",
                              )}
                            >
                              <span
                                className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[10px] text-xs font-semibold text-white"
                                style={{ background: avatarColor(user.id) }}
                                aria-hidden
                              >
                                {initials(user.name)}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-2 justify-between">
                                  <span className="truncate text-[13.5px] font-medium">
                                    {user.name}
                                  </span>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "shrink-0 border px-2 py-0.5 text-[11px]",
                                      ROLE_BADGE_STYLES[user.role],
                                    )}
                                  >
                                    {ROLE_LABELS[user.role]}
                                  </Badge>
                                </span>
                                <span className="block truncate text-xs text-muted-foreground">
                                  {user.email}
                                </span>
                                <p className="mt-1 text-xs leading-4 text-muted-foreground">
                                  Full tenant access: manage tickets, agents,
                                  and tenant settings.
                                </p>
                              </span>
                              {login.isPending && login.variables === user.id ? (
                                <Loader2
                                  className="size-4 shrink-0 animate-spin text-muted-foreground"
                                  aria-hidden
                                />
                              ) : null}
                            </button>
                          ))}
                      </div>
                    ) : null}

                    {users.some((user) => user.role === "agent") ? (
                      <div>
                        <p className="mb-2 px-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                          Support agents
                        </p>
                        <div className="overflow-hidden rounded-[14px] border border-border bg-card">
                          {users
                            .filter((user) => user.role === "agent")
                            .map((user, index) => (
                              <button
                                key={user.id}
                                type="button"
                                disabled={login.isPending}
                                onClick={() => login.mutate(user.id)}
                                className={cn(
                                  "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors",
                                  "hover:bg-violet-500/6 disabled:pointer-events-none disabled:opacity-60",
                                  index > 0 && "border-t border-border",
                                )}
                              >
                                <span
                                  className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-xs font-semibold text-white"
                                  style={{ background: avatarColor(user.id) }}
                                  aria-hidden
                                >
                                  {initials(user.name)}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[13.5px] font-medium">
                                    {user.name}
                                  </span>
                                  <span className="block truncate text-xs text-muted-foreground">
                                    {user.email}
                                  </span>
                                </span>
                                {login.isPending && login.variables === user.id ? (
                                  <Loader2
                                    className="size-4 shrink-0 animate-spin text-muted-foreground"
                                    aria-hidden
                                  />
                                ) : (
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "shrink-0 border px-2 py-0.5 text-[11px]",
                                      ROLE_BADGE_STYLES[user.role],
                                    )}
                                  >
                                    {ROLE_LABELS[user.role]}
                                  </Badge>
                                )}
                              </button>
                            ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
