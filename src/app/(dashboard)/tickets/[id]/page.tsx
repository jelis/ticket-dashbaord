"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use } from "react";

import { CommentForm } from "@/components/comment-form";
import { PRIORITY_PILL_STYLES } from "@/components/priority-badge";
import { RelatedTickets } from "@/components/related-tickets";
import { StatusBadge } from "@/components/status-badge";
import { ticketCode } from "@/components/ticket-card";
import { TicketStatusActions } from "@/components/ticket-status-actions";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useAgents } from "@/hooks/use-agents";
import {
  useAddComment,
  useAssignTicket,
  useDeleteTicket,
  useTicket,
  useUpdateTicket,
  useUpdateTicketStatus,
} from "@/hooks/use-tickets";
import { ANONYMOUS_AVATAR_COLOR, avatarColor, initials } from "@/lib/avatar";
import { ApiError } from "@/lib/api-client";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  TICKET_PRIORITIES,
  type TicketCategory,
} from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const SECTION_LABEL_CLASS =
  "mb-2.25 text-[11.5px] font-semibold tracking-wider text-muted-foreground uppercase";

export default function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: idParam } = use(params);
  const id = Number(idParam);
  const router = useRouter();

  const ticketQuery = useTicket(id);
  const agentsQuery = useAgents();
  const updateStatus = useUpdateTicketStatus(id);
  const updateTicket = useUpdateTicket(id);
  const assignTicket = useAssignTicket(id);
  const addComment = useAddComment(id);
  const deleteTicket = useDeleteTicket();

  const notFound =
    ticketQuery.error instanceof ApiError && ticketQuery.error.status === 404;

  if (!Number.isInteger(id) || id <= 0 || notFound) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Ticket not found</h1>
        <p className="text-muted-foreground">
          The ticket you are looking for does not exist or was deleted.
        </p>
        <Button asChild variant="outline">
          <Link href="/tickets">← Back to tickets</Link>
        </Button>
      </div>
    );
  }

  if (ticketQuery.isPending) {
    return (
      <div
        className="grid gap-6 lg:grid-cols-[2fr_1fr]"
        data-testid="ticket-skeleton"
      >
        <div className="space-y-4">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
        <Skeleton className="h-120 w-full" />
      </div>
    );
  }

  if (ticketQuery.isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Failed to load ticket</AlertTitle>
        <AlertDescription className="flex items-center gap-3">
          {ticketQuery.error.message}
          <Button
            size="sm"
            variant="outline"
            onClick={() => ticketQuery.refetch()}
          >
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const ticket = ticketQuery.data;
  const agents = agentsQuery.data ?? [];
  const mutating = updateTicket.isPending || assignTicket.isPending;

  return (
    <div>
      <Link
        href="/tickets"
        className="mb-2 inline-flex items-center gap-1.5 py-1.5 text-[13px] text-subtle transition-colors hover:text-foreground"
      >
        ← Back to tickets
      </Link>

      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <div>
          <div className="flex items-start justify-between gap-4">
            <h1 className="mb-1.5 text-[23px] font-semibold tracking-tight">
              {ticket.title}
            </h1>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete ticket"
                  disabled={deleteTicket.isPending}
                  className="shrink-0 text-faint hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this ticket?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently removes the ticket, its comments and tags.
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() =>
                      deleteTicket.mutate(ticket.id, {
                        onSuccess: () => router.push("/tickets"),
                      })
                    }
                  >
                    Delete ticket
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          <div className="mb-5.5 flex flex-wrap items-center gap-2.5 text-[12.5px] text-muted-foreground">
            <span className="font-mono">{ticketCode(ticket.id)}</span>
            <span aria-hidden>·</span>
            <span>Created {formatDate(ticket.createdAt)}</span>
            <span aria-hidden>·</span>
            <span>
              Requested by{" "}
              <span className="font-medium text-subtle">
                {ticket.requester.name}
              </span>{" "}
              ({ticket.requester.email})
            </span>
          </div>

          <div className="mb-7 rounded-xl border border-border bg-card px-5 py-4.5 text-[13.5px] leading-relaxed whitespace-pre-wrap text-subtle">
            {ticket.description}
          </div>

          <h2 className="mb-3.5 text-[13px] font-semibold tracking-wider text-muted-foreground uppercase">
            Comments
          </h2>

          <div className="mb-5 flex flex-col gap-4">
            {ticket.comments.length === 0 && (
              <p className="text-[13px] text-muted-foreground">
                No comments yet. A resolution note is required before this
                ticket can be resolved.
              </p>
            )}
            {ticket.comments.map((comment) => (
              <div key={comment.id} className="flex gap-3">
                <span
                  className="flex size-7.5 shrink-0 items-center justify-center rounded-[9px] text-[11px] font-semibold text-white"
                  style={{
                    background: comment.author
                      ? avatarColor(comment.author.id)
                      : ANONYMOUS_AVATAR_COLOR,
                  }}
                  aria-hidden
                >
                  {comment.author ? initials(comment.author.name) : "?"}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-baseline gap-2">
                    <span className="text-[13px] font-medium">
                      {comment.author?.name ?? "Anonymous"}
                    </span>
                    {comment.isResolutionNote && (
                      <span className="rounded-full border border-green-600/20 bg-green-600/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-green-700 dark:text-green-300">
                        Resolution note
                      </span>
                    )}
                    <span className="text-[11.5px] text-faint">
                      {formatDateTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="text-[13px] leading-normal whitespace-pre-wrap text-subtle">
                    {comment.body}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <CommentForm
            agents={agents}
            isPending={addComment.isPending}
            onSubmit={(input) => addComment.mutate(input)}
          />
        </div>

        <div className="flex flex-col gap-4 rounded-[14px] border border-border bg-card p-4.5">
          <div>
            <p className={SECTION_LABEL_CLASS}>Status</p>
            <div className="mb-2.5">
              <StatusBadge status={ticket.status} />
            </div>
            <TicketStatusActions
              status={ticket.status}
              isPending={updateStatus.isPending}
              onTransition={(next) => updateStatus.mutate(next)}
            />
          </div>

          <div className="border-t border-border pt-4">
            <p className={SECTION_LABEL_CLASS}>Priority</p>
            <div className="flex flex-wrap gap-1.5">
              {[...TICKET_PRIORITIES].reverse().map((priority) => {
                const active = ticket.priority === priority;
                return (
                  <button
                    key={priority}
                    type="button"
                    disabled={mutating || active}
                    onClick={() => updateTicket.mutate({ priority })}
                    aria-pressed={active}
                    className={cn(
                      "rounded-[7px] border px-2.75 py-1.5 text-xs font-medium transition-colors disabled:pointer-events-none",
                      active
                        ? cn("border-transparent", PRIORITY_PILL_STYLES[priority])
                        : "border-input bg-transparent text-subtle hover:text-foreground",
                    )}
                  >
                    {PRIORITY_LABELS[priority]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <p className={SECTION_LABEL_CLASS}>Assignee</p>
            <div className="flex flex-col gap-1">
              {[null, ...agents].map((agent) => {
                const selected = ticket.assigneeId === (agent?.id ?? null);
                return (
                  <button
                    key={agent?.id ?? "unassigned"}
                    type="button"
                    disabled={mutating}
                    onClick={() => assignTicket.mutate(agent?.id ?? null)}
                    className={cn(
                      "flex items-center gap-2.25 rounded-lg border px-2 py-1.5 text-left text-[12.5px] text-subtle transition-colors disabled:pointer-events-none",
                      selected
                        ? "border-violet-600/40 bg-violet-600/6 dark:bg-violet-600/8"
                        : "border-transparent hover:bg-muted",
                    )}
                  >
                    <span
                      className="flex size-6 shrink-0 items-center justify-center rounded-[7px] text-[10px] font-semibold text-white"
                      style={{
                        background: agent
                          ? avatarColor(agent.id)
                          : ANONYMOUS_AVATAR_COLOR,
                      }}
                      aria-hidden
                    >
                      {agent ? initials(agent.name) : "—"}
                    </span>
                    <span className="truncate">
                      {agent?.name ?? "Unassigned"}
                    </span>
                    {selected && (
                      <span
                        className="ml-auto text-[13px] text-violet-600 dark:text-violet-400"
                        aria-hidden
                      >
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <p className={SECTION_LABEL_CLASS}>Tags</p>
            {ticket.tags.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No tags</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {ticket.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.25 rounded-full border border-input bg-background py-0.75 pr-1.5 pl-2.5 text-[11.5px] text-subtle dark:bg-muted/50"
                  >
                    {tag}
                    <button
                      type="button"
                      disabled={mutating}
                      onClick={() =>
                        updateTicket.mutate({
                          tags: ticket.tags.filter((t) => t !== tag),
                        })
                      }
                      aria-label={`Remove tag ${tag}`}
                      className="p-0.5 text-xs leading-none text-faint transition-colors hover:text-foreground"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-border pt-4">
            <p className={SECTION_LABEL_CLASS}>Related Tickets</p>
            <RelatedTickets ticketId={ticket.id} />
          </div>

          <div className="border-t border-border pt-4">
            <p className={SECTION_LABEL_CLASS}>Details</p>
            <dl className="space-y-2 text-[12.5px]">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Category</dt>
                <dd>
                  {CATEGORY_LABELS[ticket.category as TicketCategory] ??
                    ticket.category}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Updated</dt>
                <dd>{formatDateTime(ticket.updatedAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
