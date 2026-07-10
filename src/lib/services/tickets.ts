import { and, asc, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { tickets, ticketTags } from "@/db/schema";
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

const agentSummaryColumns = {
  columns: { id: true, name: true, email: true },
} as const;

type TicketListRow = Awaited<ReturnType<typeof queryTicketList>>[number];

function queryTicketList(query: TicketListQuery) {
  const conditions = [
    query.status ? eq(tickets.status, query.status) : undefined,
    query.priority ? eq(tickets.priority, query.priority) : undefined,
  ].filter((condition) => condition !== undefined);

  return db.query.tickets.findMany({
    where: conditions.length > 0 ? and(...conditions) : undefined,
    orderBy: [desc(tickets.createdAt)],
    with: {
      tags: { columns: { tag: true } },
      requester: agentSummaryColumns,
      assignee: agentSummaryColumns,
      comments: { columns: { id: true } },
    },
  });
}

function serializeListRow(row: TicketListRow): TicketListItemDTO {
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
  };
}

export async function listTickets(
  query: TicketListQuery,
): Promise<TicketListItemDTO[]> {
  const rows = await queryTicketList(query);
  return rows.map(serializeListRow);
}

export async function getTicketDetail(
  id: number,
): Promise<TicketDetailDTO | null> {
  const row = await db.query.tickets.findFirst({
    where: eq(tickets.id, id),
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
  input: CreateTicketInput,
): Promise<TicketDetailDTO> {
  const uniqueTags = [...new Set(input.tags)];

  const created = await db.transaction(async (tx) => {
    const [ticket] = await tx
      .insert(tickets)
      .values({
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

  const detail = await getTicketDetail(created.id);
  if (!detail) {
    throw new Error(`Ticket ${created.id} vanished right after creation`);
  }
  return detail;
}

export async function updateTicket(
  id: number,
  input: UpdateTicketInput,
): Promise<TicketDetailDTO | null> {
  const existing = await db.query.tickets.findFirst({
    where: eq(tickets.id, id),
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

  return getTicketDetail(id);
}

export async function deleteTicket(id: number): Promise<boolean> {
  const deleted = await db
    .delete(tickets)
    .where(eq(tickets.id, id))
    .returning({ id: tickets.id });
  return deleted.length > 0;
}
