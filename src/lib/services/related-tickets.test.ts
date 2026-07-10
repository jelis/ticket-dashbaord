import { describe, expect, it } from "vitest";

import {
  CATEGORY_WEIGHT,
  relatedScore,
  TAG_WEIGHT,
  tagOverlapRatio,
} from "./related-scoring";

describe("tagOverlapRatio (Jaccard)", () => {
  it("is 1 for identical tag sets", () => {
    expect(tagOverlapRatio(["auth", "login"], ["auth", "login"])).toBe(1);
  });

  it("is 0 for disjoint tag sets", () => {
    expect(tagOverlapRatio(["auth"], ["billing"])).toBe(0);
  });

  it("computes |intersection| / |union| for partial overlap", () => {
    // {auth, login} ∪ {auth, billing} = 3, intersection = 1
    expect(tagOverlapRatio(["auth", "login"], ["auth", "billing"])).toBeCloseTo(
      1 / 3,
    );
  });

  it("is 0 when both sets are empty", () => {
    expect(tagOverlapRatio([], [])).toBe(0);
  });

  it("is 0 when only one set is empty", () => {
    expect(tagOverlapRatio([], ["auth"])).toBe(0);
    expect(tagOverlapRatio(["auth"], [])).toBe(0);
  });

  it("ignores duplicate tags", () => {
    expect(tagOverlapRatio(["auth", "auth"], ["auth"])).toBe(1);
  });
});

describe("relatedScore", () => {
  it("weights same-category matches at 0.6 and tag overlap at 0.4", () => {
    expect(CATEGORY_WEIGHT).toBe(0.6);
    expect(TAG_WEIGHT).toBe(0.4);
    expect(relatedScore(true, 0)).toBeCloseTo(0.6);
    expect(relatedScore(false, 1)).toBeCloseTo(0.4);
    expect(relatedScore(true, 1)).toBeCloseTo(1);
    expect(relatedScore(true, 0.25)).toBeCloseTo(0.6 + 0.25 * 0.4);
  });

  it("is 0 when there is no similarity at all", () => {
    expect(relatedScore(false, 0)).toBe(0);
  });

  it("ranks same-category tickets above cross-category tickets with weak tag overlap", () => {
    const crossCategory = relatedScore(false, 0.3);
    const sameCategory = relatedScore(true, 0.1);
    expect(sameCategory).toBeGreaterThan(crossCategory);
  });

  it("orders candidates deterministically by combined score", () => {
    const candidates = [
      { id: 1, score: relatedScore(false, 0.0) },
      { id: 2, score: relatedScore(true, 0.5) },
      { id: 3, score: relatedScore(true, 1.0) },
    ];
    const ranked = [...candidates].sort((a, b) => b.score - a.score);
    expect(ranked.map((candidate) => candidate.id)).toEqual([3, 2, 1]);
  });
});
