/**
 * Pure scoring logic for takeover suggestions ("you solved a similar
 * ticket — take this one over"), kept free of database imports so it can
 * be unit-tested. The SQL in ticket-suggestions.ts implements the same
 * formula; these functions are its executable specification.
 *
 * Note: this deliberately uses a cheaper signal than the related-tickets
 * ranking (hybrid-related-tickets.ts). Takeover suggestions run inside
 * the ticket-list query for every request, so they stick to two signals
 * that PostgreSQL can compute without loading ticket text: a binary
 * category match and the Jaccard ratio of the tag sets.
 */
export const CATEGORY_WEIGHT = 0.6;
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
  sameCategory: boolean,
  tagOverlap: number,
): number {
  return (sameCategory ? 1 : 0) * CATEGORY_WEIGHT + tagOverlap * TAG_WEIGHT;
}

/**
 * Minimum related-ticket score before the system suggests an agent takes
 * over an unassigned ticket because they solved a similar one. Set to
 * CATEGORY_WEIGHT, so the solved ticket must at least share the category —
 * tag overlap alone (max TAG_WEIGHT) never triggers a takeover suggestion.
 */
export const TAKEOVER_MIN_SCORE = CATEGORY_WEIGHT;

export function qualifiesForTakeover(
  sameCategory: boolean,
  tagOverlap: number,
): boolean {
  return relatedScore(sameCategory, tagOverlap) >= TAKEOVER_MIN_SCORE;
}
