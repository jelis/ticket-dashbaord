"use client";

import { Link2, Trash2, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";

import { useAuth } from "@/components/auth-provider";
import { CommentForm } from "@/components/comment-form";
import { AssigneePicker } from "@/components/assignee-picker";
import { PRIORITY_PILL_STYLES } from "@/components/priority-badge";
import { RelatedTickets } from "@/components/related-tickets";
import { StatusBadge } from "@/components/status-badge";
import { ticketCode } from "@/components/ticket-card";
import { TicketStatusActions } from "@/components/ticket-status-actions";
import { TagInput } from "@/components/tag-input";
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
  useRelatedTickets,
  useTicket,
  useUpdateTicket,
  useUpdateTicketStatus,
} from "@/hooks/use-tickets";
import { ANONYMOUS_AVATAR_COLOR, avatarColor, initials } from "@/lib/avatar";
import { ApiError } from "@/lib/api-client";
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  TICKET_PRIORITIES,
  type TicketCategory,
} from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import { TAKEOVER_MIN_SCORE } from "@/lib/services/related-scoring";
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
  const { canManage, user } = useAuth();
  const [titleDraft, setTitleDraft] = useState("");
  const [descriptionDraft, setDescriptionDraft] = useState("");
  const [categoryDraft, setCategoryDraft] = useState<TicketCategory | "">("");
  const [tagsDraft, setTagsDraft] = useState<string[]>([]);
  const [tagsInput, setTagsInput] = useState("");

  const ticketQuery = useTicket(id);
  const relatedTicketsQuery = useRelatedTickets(id, 3);
  const agentsQuery = useAgents();
  const updateStatus = useUpdateTicketStatus(id);
  const updateTicket = useUpdateTicket(id);
  const assignTicket = useAssignTicket(id);
  const addComment = useAddComment(id);
  const deleteTicket = useDeleteTicket();

  const notFound =
    ticketQuery.error instanceof ApiError && ticketQuery.error.status === 404;

  useEffect(() => {
    if (!ticketQuery.data) {
      return;
    }

    setTitleDraft(ticketQuery.data.title);
    setDescriptionDraft(ticketQuery.data.description);
    setCategoryDraft(ticketQuery.data.category as TicketCategory);
    setTagsDraft(ticketQuery.data.tags);
    setTagsInput("");
  }, [ticketQuery.data]);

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
  const hasOwnResolutionNote = ticket.comments.some(
    (comment) => comment.isResolutionNote,
  );
  const needsSuggestion = ticket.status === "open" || ticket.status === "in_progress";
  const possibleSolution = needsSuggestion && !hasOwnResolutionNote
    ? relatedTicketsQuery.data?.find(
        (relatedTicket) =>
          relatedTicket.solution &&
          (relatedTicket.status === "resolved" ||
            relatedTicket.status === "closed"),
      )
    : undefined;
  const suggestedAssigneeId = possibleSolution?.solutionAuthorId ?? null;

  // Nudge the signed-in agent to take over an unassigned ticket when they
  // authored the resolution note on a sufficiently similar ticket.
  const takeoverSource =
    ticket.assigneeId === null && ticket.status === "open" && user
      ? relatedTicketsQuery.data?.find(
          (relatedTicket) =>
            relatedTicket.solutionAuthorId === user.id &&
            relatedTicket.score >= TAKEOVER_MIN_SCORE,
        )
      : undefined;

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
            <div className="min-w-0 flex-1">
              {canManage ? (
                <input
                  value={titleDraft}
                  onChange={(event) => setTitleDraft(event.target.value)}
                  onBlur={() => {
                    const nextTitle = titleDraft.trim();
                    if (nextTitle && nextTitle !== ticket.title) {
                      updateTicket.mutate({ title: nextTitle });
                    } else {
                      setTitleDraft(ticket.title);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.currentTarget.blur();
                    }
                    if (event.key === "Escape") {
                      event.preventDefault();
                      setTitleDraft(ticket.title);
                      event.currentTarget.blur();
                    }
                  }}
                  aria-label="Ticket title"
                  className="mb-1.5 w-full border-0 bg-transparent p-0 text-[23px] font-semibold tracking-tight text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-0"
                />
              ) : (
                <h1 className="mb-1.5 text-[23px] font-semibold tracking-tight">
                  {ticket.title}
                </h1>
              )}
            </div>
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

          <div className="mb-7 rounded-xl border border-border bg-card px-5 py-4.5">
            {canManage ? (
              <textarea
                value={descriptionDraft}
                onChange={(event) => setDescriptionDraft(event.target.value)}
                onBlur={() => {
                  const nextDescription = descriptionDraft.trim();
                  if (nextDescription && nextDescription !== ticket.description) {
                    updateTicket.mutate({ description: nextDescription });
                  } else {
                    setDescriptionDraft(ticket.description);
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    setDescriptionDraft(ticket.description);
                    event.currentTarget.blur();
                  }
                }}
                aria-label="Ticket description"
                className="min-h-28 w-full resize-y border-0 bg-transparent p-0 text-[13.5px] leading-relaxed text-subtle outline-none placeholder:text-muted-foreground focus-visible:ring-0"
              />
            ) : (
              <div className="text-[13.5px] leading-relaxed whitespace-pre-wrap text-subtle">
                {ticket.description}
              </div>
            )}
          </div>

          {takeoverSource && user && (
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-500/25 bg-violet-500/6 px-5 py-4 dark:bg-violet-500/10">
              <div className="min-w-0">
                <p className="mb-1 text-[11.5px] font-semibold tracking-wider text-violet-700 uppercase dark:text-violet-300">
                  Suggested for you
                </p>
                <p className="text-[13px] leading-relaxed text-subtle">
                  You resolved the similar ticket{" "}
                  <Link
                    href={`/tickets/${takeoverSource.id}`}
                    className="font-medium text-violet-700 transition-colors hover:text-violet-600 dark:text-violet-300 dark:hover:text-violet-200"
                  >
                    {ticketCode(takeoverSource.id)} {takeoverSource.title}
                  </Link>
                  {" — "}want to take this one over?
                </p>
              </div>
              <Button
                onClick={() => assignTicket.mutate(user.id)}
                disabled={mutating}
                className="h-8.5 shrink-0 gap-1.5 bg-violet-600 px-3.5 text-[13px] text-white hover:bg-violet-500"
              >
                <UserPlus className="size-3.5" aria-hidden />
                Assign to me
              </Button>
            </div>
          )}

          {possibleSolution && (
            <div className="mb-7 rounded-xl border border-emerald-500/20 bg-emerald-500/6 px-5 py-4 text-[13px] leading-relaxed text-subtle dark:bg-emerald-500/8">
              <p className="mb-1.5 text-[11.5px] font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
                Possible solution from a related ticket
              </p>
              <Link
                href={`/tickets/${possibleSolution.id}`}
                className="mb-1.5 inline-flex items-center gap-1 text-[13px] font-medium text-emerald-800 transition-colors hover:text-emerald-700 dark:text-emerald-200 dark:hover:text-emerald-100"
              >
                <Link2 className="size-3.5 shrink-0" aria-hidden />
                {ticketCode(possibleSolution.id)} {possibleSolution.title}
              </Link>
              <p className="whitespace-pre-wrap text-emerald-950/90 dark:text-emerald-50/90">
                {possibleSolution.solution}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={addComment.isPending}
                onClick={() =>
                  addComment.mutate({
                    body: possibleSolution.solution ?? "",
                    isResolutionNote: true,
                  })
                }
                className="mt-3 h-8 border-emerald-500/25 bg-transparent text-[12px] text-emerald-800 hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-200 dark:hover:text-emerald-100"
              >
                Accept suggested resolution
              </Button>
            </div>
          )}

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
              assigneeId={ticket.assigneeId}
              isPending={updateStatus.isPending}
              onTransition={(next) => updateStatus.mutate(next)}
            />
          </div>

          <div className="border-t border-border pt-4">
            <p className={SECTION_LABEL_CLASS}>Priority</p>
            {!canManage ? (
              <span
                className={cn(
                  "inline-flex rounded-[7px] border border-transparent px-2.75 py-1.5 text-xs font-medium",
                  PRIORITY_PILL_STYLES[ticket.priority],
                )}
              >
                {PRIORITY_LABELS[ticket.priority]}
              </span>
            ) : (
            <div className="flex flex-wrap gap-1.5">
              {[...TICKET_PRIORITIES].reverse().map((priority) => {
                const active = ticket.priority === priority;
                return (
                  <Button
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
                  </Button>
                );
              })}
            </div>
            )}
          </div>

          <div className="border-t border-border pt-4">
            <p className={SECTION_LABEL_CLASS}>Assignee</p>
            {suggestedAssigneeId !== null && (
              <p className="mb-2 text-[11.5px] text-emerald-700 dark:text-emerald-300">
                Suggested from a related resolved ticket.
              </p>
            )}
            <AssigneePicker
              agents={agents}
              value={ticket.assigneeId}
              onChange={(assigneeId) => assignTicket.mutate(assigneeId)}
              isPending={mutating}
              suggestedAgentId={suggestedAssigneeId}
              currentUserId={user?.id ?? null}
            />
          </div>

          <div className="border-t border-border pt-4">
            <p className={SECTION_LABEL_CLASS}>Tags</p>
            {canManage ? (
              <TagInput
                id="ticket-tags"
                tags={tagsDraft}
                inputValue={tagsInput}
                onInputValueChange={setTagsInput}
                onTagsChange={setTagsDraft}
                onBlur={(event) => {
                  const nextFocused = event.relatedTarget as Node | null;
                  if (nextFocused && event.currentTarget.contains(nextFocused)) {
                    return;
                  }

                  const nextTags = tagsDraft;
                  const currentTags = ticket.tags;
                  const isDifferent =
                    nextTags.length !== currentTags.length ||
                    nextTags.some((tag, index) => tag !== currentTags[index]);

                  if (isDifferent) {
                    updateTicket.mutate({ tags: nextTags });
                  }
                }}
                className="mt-2"
              />
            ) : ticket.tags.length === 0 ? (
              <p className="text-[12.5px] text-muted-foreground">No tags</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {ticket.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.25 rounded-full border border-input bg-background py-0.75 px-2.5 text-[11.5px] text-subtle dark:bg-muted/50"
                  >
                    {tag}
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
                  {canManage ? (
                    <select
                      value={categoryDraft}
                      onChange={(event) => {
                        const nextCategory = event.target.value as TicketCategory;
                        setCategoryDraft(nextCategory);
                        updateTicket.mutate({ category: nextCategory });
                      }}
                      aria-label="Ticket category"
                      className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-[12px] text-subtle outline-none focus-visible:border-ring"
                    >
                      {Object.keys(CATEGORY_LABELS).map((category) => (
                        <option key={category} value={category}>
                          {CATEGORY_LABELS[category as TicketCategory]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="inline-flex items-stretch overflow-hidden rounded-full border border-input bg-background">
                      <span
                        className={cn(
                          "w-1.5",
                          CATEGORY_COLORS[ticket.category as TicketCategory] ??
                            "bg-slate-500",
                        )}
                        aria-hidden
                      />
                      <span className="px-2.25 py-1 text-[12px] text-subtle">
                        {CATEGORY_LABELS[ticket.category as TicketCategory] ??
                          ticket.category}
                      </span>
                    </span>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Updated</dt>
                <dd>{formatDateTime(ticket.updatedAt)}</dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-border pt-4">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  aria-label="Delete ticket"
                  disabled={deleteTicket.isPending}
                  className="h-9 w-full justify-start gap-2 border-destructive/20 bg-transparent text-destructive hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden />
                  Delete ticket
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
        </div>
      </div>
    </div>
  );
}
