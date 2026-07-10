import { sql } from "drizzle-orm";

import { db } from "@/db";
import {
  CATEGORY_WEIGHT,
  TAG_WEIGHT,
  TAKEOVER_MIN_SCORE,
} from "./related-scoring";

/**
 * Finds the unassigned open tickets the given agent should be nudged to
 * take over: tickets similar to one they already solved, where "solved"
 * means they authored the resolution note on a resolved/closed ticket.
 *
 * Similarity reuses the related-ticket score (category match weighted at
 * CATEGORY_WEIGHT plus Jaccard tag overlap weighted at TAG_WEIGHT) and a
 * pair qualifies at TAKEOVER_MIN_SCORE — the same rule as
 * `qualifiesForTakeover` in related-scoring.ts. The pairwise comparison
 * runs in PostgreSQL so only the matching ticket ids leave the database.
 */
export async function findTakeoverSuggestionIds(
  tenantId: number,
  agentId: number,
): Promise<Set<number>> {
  const rows = await db.execute(sql`
    WITH my_solved AS (
      SELECT DISTINCT t.id, t.category
      FROM tickets t
      JOIN comments c
        ON c.ticket_id = t.id
       AND c.is_resolution_note
       AND c.author_id = ${agentId}
      WHERE t.tenant_id = ${tenantId}
        AND t.status IN ('resolved', 'closed')
    ),
    open_unassigned AS (
      SELECT id, category
      FROM tickets
      WHERE tenant_id = ${tenantId}
        AND assignee_id IS NULL
        AND status = 'open'
    ),
    tag_counts AS (
      SELECT ticket_id, COUNT(*)::int AS tag_count
      FROM ticket_tags
      GROUP BY ticket_id
    ),
    pair_overlaps AS (
      SELECT
        ot.ticket_id AS open_id,
        st.ticket_id AS solved_id,
        COUNT(*)::int AS overlap_count
      FROM ticket_tags ot
      JOIN ticket_tags st ON st.tag = ot.tag
      WHERE ot.ticket_id IN (SELECT id FROM open_unassigned)
        AND st.ticket_id IN (SELECT id FROM my_solved)
      GROUP BY ot.ticket_id, st.ticket_id
    )
    SELECT DISTINCT o.id
    FROM open_unassigned o
    CROSS JOIN my_solved s
    LEFT JOIN tag_counts oc ON oc.ticket_id = o.id
    LEFT JOIN tag_counts sc ON sc.ticket_id = s.id
    LEFT JOIN pair_overlaps po ON po.open_id = o.id AND po.solved_id = s.id
    WHERE (CASE WHEN o.category = s.category THEN 1 ELSE 0 END) * ${CATEGORY_WEIGHT}::float8
        + COALESCE(
            po.overlap_count::float8 / NULLIF(
              COALESCE(oc.tag_count, 0) + COALESCE(sc.tag_count, 0) - COALESCE(po.overlap_count, 0),
              0
            ),
            0
          ) * ${TAG_WEIGHT}::float8
        >= ${TAKEOVER_MIN_SCORE}::float8
  `);

  return new Set((rows as unknown as { id: number }[]).map((row) => row.id));
}
