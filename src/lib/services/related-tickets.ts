import { sql } from "drizzle-orm";

import { db } from "@/db";
import type { TicketPriority, TicketStatus } from "@/lib/constants";

/**
 * Related tickets are scored with a weighted combination of
 * pg_trgm text similarity (title + description) and tag overlap:
 *
 *   score = trgm_similarity * 0.6 + tag_overlap_ratio * 0.4
 *
 * Tag overlap is the Jaccard ratio: |intersection| / |union|.
 */
export const TRGM_WEIGHT = 0.6;
export const TAG_WEIGHT = 0.4;

export function tagOverlapRatio(
  sourceTags: readonly string[],
  candidateTags: readonly string[],
): number {
  if (sourceTags.length === 0 && candidateTags.length === 0) {
    return 0;
  }
  const source = new Set(sourceTags);
  const candidate = new Set(candidateTags);
  let intersection = 0;
  for (const tag of candidate) {
    if (source.has(tag)) {
      intersection += 1;
    }
  }
  const union = source.size + candidate.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function relatedScore(
  trgmSimilarity: number,
  tagOverlap: number,
): number {
  return trgmSimilarity * TRGM_WEIGHT + tagOverlap * TAG_WEIGHT;
}

export interface RelatedTicket {
  id: number;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: string;
  createdAt: string;
  trgmSimilarity: number;
  tagOverlapRatio: number;
  score: number;
}

/**
 * Finds the top `limit` tickets most similar to the given ticket.
 * Scoring runs entirely in PostgreSQL so it can use the GIN trigram
 * index and only ship the top N rows to the app.
 *
 * Returns null when the source ticket does not exist.
 */
export async function findRelatedTickets(
  ticketId: number,
  limit: number,
): Promise<RelatedTicket[] | null> {
  const source = await db.query.tickets.findFirst({
    where: (tickets, { eq }) => eq(tickets.id, ticketId),
    columns: { id: true, title: true, description: true },
    with: { tags: { columns: { tag: true } } },
  });

  if (!source) {
    return null;
  }

  const sourceText = `${source.title} ${source.description}`;
  const sourceTags = source.tags.map((row) => row.tag);
  const sourceTagCount = sourceTags.length;
  // Bound as a single jsonb parameter; drizzle would expand a raw JS array
  // into a tuple, which PostgreSQL cannot treat as an array.
  const sourceTagsJson = JSON.stringify(sourceTags);

  const rows = await db.execute(sql`
    WITH source_tags AS (
      SELECT jsonb_array_elements_text(${sourceTagsJson}::jsonb) AS tag
    ),
    candidate_tags AS (
      SELECT
        ticket_id,
        COUNT(*)::int AS tag_count,
        COUNT(*) FILTER (WHERE tag IN (SELECT tag FROM source_tags))::int AS overlap_count
      FROM ticket_tags
      GROUP BY ticket_id
    ),
    scored AS (
      SELECT
        t.id,
        t.title,
        t.status,
        t.priority,
        t.category,
        t.created_at AS "createdAt",
        similarity(t.title || ' ' || t.description, ${sourceText})::float8 AS "trgmSimilarity",
        COALESCE(
          ct.overlap_count::float8
            / NULLIF(${sourceTagCount} + ct.tag_count - ct.overlap_count, 0),
          0
        )::float8 AS "tagOverlapRatio"
      FROM tickets t
      LEFT JOIN candidate_tags ct ON ct.ticket_id = t.id
      WHERE t.id <> ${ticketId}
    )
    SELECT
      *,
      ("trgmSimilarity" * ${TRGM_WEIGHT} + "tagOverlapRatio" * ${TAG_WEIGHT})::float8 AS score
    FROM scored
    ORDER BY score DESC, id ASC
    LIMIT ${limit}
  `);

  return (rows as unknown as (Omit<RelatedTicket, "createdAt"> & { createdAt: Date | string })[]).map(
    (row) => ({
      ...row,
      // Raw db.execute rows return timestamps as PG strings, not Dates.
      createdAt: new Date(row.createdAt).toISOString(),
    }),
  );
}
