import { db } from "@/db";
import type { TicketPriority, TicketStatus } from "@/lib/constants";
import {
  buildHybridTicket,
  getJaccardIndex,
  getTopNRelatedTickets,
} from "./hybrid-related-tickets";

export interface RelatedTicket {
  id: number;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: string;
  createdAt: string;
  sameCategory: boolean;
  tagOverlapRatio: number;
  score: number;
  solution: string | null;
  solutionAuthorId: number | null;
}

type RelatedTicketCandidate = {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: string;
  createdAt: Date;
  tags: string[];
  comments: {
    id: number;
    authorId: number | null;
    body: string;
    isResolutionNote: boolean;
    createdAt: Date;
  }[];
};

/**
 * Finds the top `limit` tickets most related to the given ticket.
 * The ranking favors tickets in the same category, then combines shared
 * tag overlap with title-word overlap so tickets with similar wording can
 * still surface even when their tags are not identical.
 *
 * Returns null when the source ticket does not exist.
 */
export async function findRelatedTickets(
  tenantId: number,
  ticketId: number,
  limit: number,
): Promise<RelatedTicket[] | null> {
  const source = await db.query.tickets.findFirst({
    where: (tickets, { and, eq }) =>
      and(eq(tickets.id, ticketId), eq(tickets.tenantId, tenantId)),
    columns: { id: true, title: true, description: true, category: true },
    with: {
      tags: { columns: { tag: true } },
      comments: {
        columns: {
          id: true,
          authorId: true,
          body: true,
          isResolutionNote: true,
          createdAt: true,
        },
      },
    },
  });

  if (!source) {
    return null;
  }

  const candidates = await db.query.tickets.findMany({
    where: (tickets, { and, eq, ne }) =>
      and(eq(tickets.tenantId, tenantId), ne(tickets.id, ticketId)),
    columns: {
      id: true,
      title: true,
      description: true,
      status: true,
      priority: true,
      category: true,
      createdAt: true,
    },
    with: {
      tags: { columns: { tag: true } },
      comments: {
        columns: {
          id: true,
          authorId: true,
          body: true,
          isResolutionNote: true,
          createdAt: true,
        },
      },
    },
  });

  const sourceTicket = buildHybridTicket(
    String(source.id),
    source.category,
    source.title,
    source.description,
    source.tags.map((row) => row.tag),
    [source.title, source.description, ...source.comments.map((comment) => comment.body)],
  );

  const candidateRows: RelatedTicketCandidate[] = candidates.map((candidate) => ({
    id: candidate.id,
    title: candidate.title,
    description: candidate.description,
    status: candidate.status,
    priority: candidate.priority,
    category: candidate.category,
    createdAt: candidate.createdAt,
    tags: candidate.tags.map((row) => row.tag),
    comments: candidate.comments.map((comment) => ({
      id: comment.id,
      authorId: comment.authorId,
      body: comment.body,
      isResolutionNote: comment.isResolutionNote,
      createdAt: comment.createdAt,
    })),
  }));

  const scored = getTopNRelatedTickets(
    sourceTicket,
    candidateRows.map((candidate) =>
      buildHybridTicket(
        String(candidate.id),
        candidate.category,
        candidate.title,
        candidate.description,
        candidate.tags,
        [candidate.title, candidate.description, ...candidate.comments.map((comment) => comment.body)],
      ),
    ),
    limit,
  );

  const candidateById = new Map(candidateRows.map((candidate) => [String(candidate.id), candidate]));

  return scored.map((scoredCandidate) => {
    const candidate = candidateById.get(String(scoredCandidate.id));
    if (!candidate) {
      throw new Error("Related ticket candidate missing during scoring.");
    }

    const sourceTags = sourceTicket.tags;
    const candidateTags = candidate.tags;
    const resolutionNote = candidate.comments
      .filter((comment) => comment.isResolutionNote)
      .sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime() || left.id - right.id)[0];

    return {
      id: candidate.id,
      title: candidate.title,
      status: candidate.status,
      priority: candidate.priority,
      category: candidate.category,
      createdAt: candidate.createdAt.toISOString(),
      sameCategory: candidate.category === source.category,
      tagOverlapRatio: getJaccardIndex(sourceTags, candidateTags),
      score: scoredCandidate.score,
      solution: resolutionNote?.body ?? null,
      solutionAuthorId: resolutionNote?.authorId ?? null,
    } satisfies RelatedTicket;
  });
}
