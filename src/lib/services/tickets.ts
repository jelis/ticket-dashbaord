import { and, asc, count, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { comments, tickets, ticketTags } from "@/db/schema";
import type {
  CommentDTO,
  TicketDetailDTO,
  TicketListItemDTO,
} from "@/lib/types";
import type {
  CreateTicketInput,
  TicketListQuery,
  UpdateTicketInput,
} from "@/lib/validations/ticket";
import { findTakeoverSuggestionIds } from "./ticket-suggestions";

const agentSummaryColumns = {
  columns: { id: true, name: true, email: true },
} as const;

type TicketListRow = Awaited<ReturnType<typeof queryTicketList>>[number];

export function isAssignmentOnlyUpdate(input: UpdateTicketInput): boolean {
  return Object.keys(input).every((field) => field === "assigneeId");
}

function queryTicketList(tenantId: number, query: TicketListQuery) {
  const conditions = [
    eq(tickets.tenantId, tenantId),
    query.status ? eq(tickets.status, query.status) : undefined,
    query.priority ? eq(tickets.priority, query.priority) : undefined,
    query.category ? eq(tickets.category, query.category) : undefined,
  ].filter((condition) => condition !== undefined);

  return db.query.tickets.findMany({
    where: and(...conditions),
    orderBy: [desc(tickets.createdAt)],
    with: {
      tags: { columns: { tag: true } },
      requester: agentSummaryColumns,
      assignee: agentSummaryColumns,
    },
  });
}

/** Comment counts aggregated in SQL — the list never loads comment rows. */
async function countCommentsByTicket(
  tenantId: number,
): Promise<Map<number, number>> {
  const rows = await db
    .select({ ticketId: comments.ticketId, commentCount: count() })
    .from(comments)
    .innerJoin(tickets, eq(comments.ticketId, tickets.id))
    .where(eq(tickets.tenantId, tenantId))
    .groupBy(comments.ticketId);

  return new Map(rows.map((row) => [row.ticketId, row.commentCount]));
}

function serializeListRow(
  row: TicketListRow,
  commentCount: number,
): TicketListItemDTO {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    category: row.category,
    requesterId: row.requesterId,
    assigneeId: row.assigneeId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    tags: row.tags.map((tag) => tag.tag).sort(),
    requester: row.requester,
    assignee: row.assignee,
    commentCount,
  };
}

export async function listTickets(
  tenantId: number,
  query: TicketListQuery,
  viewerAgentId: number,
): Promise<TicketListItemDTO[]> {
  const [rows, commentCounts, takeoverIds] = await Promise.all([
    queryTicketList(tenantId, query),
    countCommentsByTicket(tenantId),
    findTakeoverSuggestionIds(tenantId, viewerAgentId),
  ]);
  return rows.map((row) => ({
    ...serializeListRow(row, commentCounts.get(row.id) ?? 0),
    suggestedForMe: takeoverIds.has(row.id),
  }));
}

export async function getTicketDetail(
  tenantId: number,
  id: number,
): Promise<TicketDetailDTO | null> {
  const row = await db.query.tickets.findFirst({
    where: and(eq(tickets.id, id), eq(tickets.tenantId, tenantId)),
    with: {
      tags: { columns: { tag: true } },
      requester: agentSummaryColumns,
      assignee: agentSummaryColumns,
      comments: {
        orderBy: (comments) => [asc(comments.createdAt), asc(comments.id)],
        with: { author: agentSummaryColumns },
      },
    },
  });

  if (!row) {
    return null;
  }

  const commentDTOs: CommentDTO[] = row.comments.map((comment) => ({
    id: comment.id,
    ticketId: comment.ticketId,
    body: comment.body,
    isResolutionNote: comment.isResolutionNote,
    createdAt: comment.createdAt.toISOString(),
    author: comment.author,
  }));

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    category: row.category,
    requesterId: row.requesterId,
    assigneeId: row.assigneeId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    tags: row.tags.map((tag) => tag.tag).sort(),
    requester: row.requester,
    assignee: row.assignee,
    commentCount: row.comments.length,
    comments: commentDTOs,
  };
}

export async function createTicket(
  tenantId: number,
  input: CreateTicketInput,
): Promise<TicketDetailDTO> {
  const uniqueTags = [...new Set(input.tags)];

  const created = await db.transaction(async (tx) => {
    const [ticket] = await tx
      .insert(tickets)
      .values({
        tenantId,
        title: input.title,
        description: input.description,
        priority: input.priority,
        category: input.category,
        requesterId: input.requesterId,
        assigneeId: input.assigneeId ?? null,
      })
      .returning();

    if (uniqueTags.length > 0) {
      await tx
        .insert(ticketTags)
        .values(uniqueTags.map((tag) => ({ ticketId: ticket.id, tag })));
    }

    return ticket;
  });

  const detail = await getTicketDetail(tenantId, created.id);
  if (!detail) {
    throw new Error(`Ticket ${created.id} vanished right after creation`);
  }
  return detail;
}

export async function updateTicket(
  tenantId: number,
  id: number,
  input: UpdateTicketInput,
): Promise<TicketDetailDTO | null> {
  const existing = await db.query.tickets.findFirst({
    where: and(eq(tickets.id, id), eq(tickets.tenantId, tenantId)),
    columns: { id: true },
  });
  if (!existing) {
    return null;
  }

  const { tags: newTags, ...fields } = input;

  await db.transaction(async (tx) => {
    await tx
      .update(tickets)
      .set({ ...fields, updatedAt: new Date() })
      .where(eq(tickets.id, id));

    if (newTags !== undefined) {
      const uniqueTags = [...new Set(newTags)];
      await tx.delete(ticketTags).where(eq(ticketTags.ticketId, id));
      if (uniqueTags.length > 0) {
        await tx
          .insert(ticketTags)
          .values(uniqueTags.map((tag) => ({ ticketId: id, tag })));
      }
    }
  });

  return getTicketDetail(tenantId, id);
}

export async function deleteTicket(
  tenantId: number,
  id: number,
): Promise<boolean> {
  const deleted = await db
    .delete(tickets)
    .where(and(eq(tickets.id, id), eq(tickets.tenantId, tenantId)))
    .returning({ id: tickets.id });
  return deleted.length > 0;
}
