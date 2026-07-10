export interface HybridTicket {
  id: string;
  category: string;
  embedding: readonly number[];
  tags: readonly string[];
  linkedEntities: readonly string[];
}

export interface ScoredHybridTicket extends HybridTicket {
  score: number;
}

/**
 * Weights of the hybrid related-tickets score. They sum to 1, so the
 * score is always in [0, 1]. Documented in ARCHITECTURE.md — keep the
 * two in sync when tuning.
 */
export const COSINE_WEIGHT = 0.45;
export const SAME_CATEGORY_WEIGHT = 0.25;
export const TAG_JACCARD_WEIGHT = 0.2;
export const HISTORICAL_WEIGHT = 0.1;

const EMBEDDING_DIMENSIONS = 64;

function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter((token) => token.length >= 2);
}

function hashToken(token: string): number {
  let hash = 0;
  for (let index = 0; index < token.length; index += 1) {
    hash = (hash * 31 + token.charCodeAt(index)) >>> 0;
  }
  return hash;
}

export function buildTextEmbedding(text: string): number[] {
  const vector = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
  const tokens = tokenizeText(text);

  for (const token of tokens) {
    const index = hashToken(token) % EMBEDDING_DIMENSIONS;
    vector[index] += 1;
  }

  return vector;
}

const LINKED_ENTITY_PATTERNS = [
  /\bPR[-\s]?(\d+)\b/gi,
  /\bEPIC[-\s]?(\d+)\b/gi,
  /\b(?:commit|sha)[:\s]+([0-9a-f]{7,40})\b/gi,
  /#(\d+)\b/g,
];

export function extractLinkedEntities(texts: readonly string[]): string[] {
  const entities = new Set<string>();

  for (const text of texts) {
    for (const pattern of LINKED_ENTITY_PATTERNS) {
      pattern.lastIndex = 0;
      for (const match of text.matchAll(pattern)) {
        const entity = match[1]?.trim();
        if (entity) {
          entities.add(entity.toUpperCase());
        }
      }
    }
  }

  return [...entities];
}

export function buildHybridTicket(
  id: string,
  category: string,
  title: string,
  description: string,
  tags: readonly string[],
  linkedEntityTexts: readonly string[],
): HybridTicket {
  return {
    id,
    category,
    embedding: buildTextEmbedding(`${title} ${description}`),
    tags,
    linkedEntities: extractLinkedEntities(linkedEntityTexts),
  };
}

function assertSameDimension(vec1: readonly number[], vec2: readonly number[]): void {
  if (vec1.length !== vec2.length) {
    throw new RangeError("Embedding vectors must have the same length.");
  }
}

export function getCosineSimilarity(
  vec1: readonly number[],
  vec2: readonly number[],
): number {
  assertSameDimension(vec1, vec2);

  let dotProduct = 0;
  let magnitude1 = 0;
  let magnitude2 = 0;

  for (let index = 0; index < vec1.length; index += 1) {
    const value1 = vec1[index];
    const value2 = vec2[index];
    dotProduct += value1 * value2;
    magnitude1 += value1 * value1;
    magnitude2 += value2 * value2;
  }

  if (magnitude1 === 0 || magnitude2 === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(magnitude1) * Math.sqrt(magnitude2));
}

export function getJaccardIndex(
  list1: readonly string[],
  list2: readonly string[],
): number {
  if (list1.length === 0 && list2.length === 0) {
    return 0;
  }

  const set1 = new Set(list1);
  const set2 = new Set(list2);
  let intersection = 0;

  for (const item of set2) {
    if (set1.has(item)) {
      intersection += 1;
    }
  }

  const union = set1.size + set2.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function getHistoricalScore(
  list1: readonly string[],
  list2: readonly string[],
): number {
  const set1 = new Set(list1);

  for (const item of list2) {
    if (set1.has(item)) {
      return 1;
    }
  }

  return 0;
}

export function getTopNRelatedTickets(
  targetTicket: HybridTicket,
  candidateTickets: readonly HybridTicket[],
  n = 3,
): ScoredHybridTicket[] {
  return candidateTickets
    .filter((candidate) => candidate.id !== targetTicket.id)
    .map((candidate) => {
      const cosineSimilarity = Math.max(
        0,
        getCosineSimilarity(targetTicket.embedding, candidate.embedding),
      );
      const sameCategory = targetTicket.category === candidate.category;
      const jaccardIndex = getJaccardIndex(targetTicket.tags, candidate.tags);
      const historicalScore = getHistoricalScore(
        targetTicket.linkedEntities,
        candidate.linkedEntities,
      );

      const score =
        COSINE_WEIGHT * cosineSimilarity +
        SAME_CATEGORY_WEIGHT * (sameCategory ? 1 : 0) +
        TAG_JACCARD_WEIGHT * jaccardIndex +
        HISTORICAL_WEIGHT * historicalScore;

      return {
        ...candidate,
        score,
      };
    })
    .sort((left, right) => right.score - left.score || left.id.localeCompare(right.id))
    .slice(0, n);
}
