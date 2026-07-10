/**
 * Pure scoring logic for related tickets, kept free of database imports
 * so it can be unit-tested and shared with the SQL implementation:
 *
 *   score = same_category * 0.6 + tag_overlap_ratio * 0.4
 *
 * The category signal is binary and tag overlap is the Jaccard ratio:
 * |intersection| / |union|.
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
