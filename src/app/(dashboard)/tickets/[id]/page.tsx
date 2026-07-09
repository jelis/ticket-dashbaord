"use client";

import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use } from "react";

import { CommentForm } from "@/components/comment-form";
import { PriorityBadge } from "@/components/priority-badge";
import { RelatedTickets } from "@/components/related-tickets";
import { StatusBadge } from "@/components/status-badge";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useAgents } from "@/hooks/use-agents";
import {
  useAddComment,
  useAssignTicket,
  useDeleteTicket,
  useTicket,
  useUpdateTicketStatus,
} from "@/hooks/use-tickets";
import { CATEGORY_LABELS, type TicketCategory } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";

const UNASSIGNED = "unassigned";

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
  const assignTicket = useAssignTicket(id);
  const addComment = useAddComment(id);
  const deleteTicket = useDeleteTicket();

  if (!Number.isInteger(id) || id <= 0 || ticketQuery.error?.status === 404) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Ticket not found</h1>
        <p className="text-muted-foreground">
          The ticket you are looking for does not exist or was deleted.
        </p>
        <Button asChild variant="outline">
          <Link href="/tickets">
            <ArrowLeft className="size-4" aria-hidden />
            Back to tickets
          </Link>
        </Button>
      </div>
    );
  }

  if (ticketQuery.isPending) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]" data-testid="ticket-skeleton">
        <div className="space-y-4">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (ticketQuery.isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Failed to load ticket</AlertTitle>
        <AlertDescription className="flex items-center gap-3">
          {ticketQuery.error.message}
          <Button size="sm" variant="outline" onClick={() => ticketQuery.refetch()}>
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const ticket = ticketQuery.data;
  const agents = agentsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/tickets">
          <ArrowLeft className="size-4" aria-hidden />
          Back to tickets
        </Link>
      </Button>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm text-muted-foreground">
              #{ticket.id}
            </span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {ticket.title}
          </h1>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={deleteTicket.isPending}>
              <Trash2 className="size-4 text-destructive" aria-hidden />
              Delete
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

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {ticket.description}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Comments ({ticket.comments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {ticket.comments.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No comments yet. A comment is required before this ticket can
                  be resolved.
                </p>
              )}
              {ticket.comments.map((comment) => (
                <div key={comment.id} className="rounded-md border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">
                      {comment.author?.name ?? "Anonymous"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {comment.body}
                  </p>
                </div>
              ))}
              <Separator />
              <CommentForm
                agents={agents}
                isPending={addComment.isPending}
                onSubmit={(input) => addComment.mutate(input)}
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase text-muted-foreground">
                  Status
                </p>
                <TicketStatusActions
                  status={ticket.status}
                  isPending={updateStatus.isPending}
                  onTransition={(next) => updateStatus.mutate(next)}
                />
              </div>
              <Separator />
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase text-muted-foreground">
                  Assignee
                </p>
                <Select
                  value={
                    ticket.assigneeId === null
                      ? UNASSIGNED
                      : String(ticket.assigneeId)
                  }
                  onValueChange={(value) =>
                    assignTicket.mutate(
                      value === UNASSIGNED ? null : Number(value),
                    )
                  }
                  disabled={assignTicket.isPending || agentsQuery.isPending}
                >
                  <SelectTrigger className="w-full" aria-label="Assign agent">
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                    {agents.map((agent) => (
                      <SelectItem key={agent.id} value={String(agent.id)}>
                        {agent.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Separator />
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Requester</dt>
                  <dd className="font-medium">{ticket.requester.name}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Category</dt>
                  <dd>
                    {CATEGORY_LABELS[ticket.category as TicketCategory] ??
                      ticket.category}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Created</dt>
                  <dd>{formatDateTime(ticket.createdAt)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Updated</dt>
                  <dd>{formatDateTime(ticket.updatedAt)}</dd>
                </div>
              </dl>
              {ticket.tags.length > 0 && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <p className="text-xs font-medium uppercase text-muted-foreground">
                      Tags
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {ticket.tags.map((tag) => (
                        <Badge key={tag} variant="secondary">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <RelatedTickets ticketId={ticket.id} />
        </div>
      </div>
    </div>
  );
}
