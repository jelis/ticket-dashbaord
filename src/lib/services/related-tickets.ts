import { sql } from "drizzle-orm";

import { db } from "@/db";
import type { TicketPriority, TicketStatus } from "@/lib/constants";
import { CATEGORY_WEIGHT, TAG_WEIGHT } from "./related-scoring";

export { CATEGORY_WEIGHT, TAG_WEIGHT } from "./related-scoring";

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
}

/**
 * Finds the top `limit` tickets most related to the given ticket.
 * The ranking favors tickets in the same category and then uses
 * shared-tag overlap to break ties within that support topic.
 * The whole computation runs in PostgreSQL so only the top N rows
 * leave the database.
 *
 * Returns null when the source ticket does not exist.
 */
export async function findRelatedTickets(
  ticketId: number,
  limit: number,
): Promise<RelatedTicket[] | null> {
  const source = await db.query.tickets.findFirst({
    where: (tickets, { eq }) => eq(tickets.id, ticketId),
    columns: { id: true, category: true },
    with: { tags: { columns: { tag: true } } },
  });

  if (!source) {
    return null;
  }

  const sourceTags = source.tags.map((row) => row.tag);
  const sourceTagCount = sourceTags.length;
  const sourceCategory = source.category;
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
        (t.category = ${sourceCategory}) AS "sameCategory",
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
      ((CASE WHEN "sameCategory" THEN 1 ELSE 0 END) * ${CATEGORY_WEIGHT}::float8 + "tagOverlapRatio" * ${TAG_WEIGHT}::float8)::float8 AS score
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
