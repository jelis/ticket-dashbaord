import { describe, expect, it } from "vitest";

import {
  COSINE_WEIGHT,
  HISTORICAL_WEIGHT,
  SAME_CATEGORY_WEIGHT,
  TAG_JACCARD_WEIGHT,
  getCosineSimilarity,
  getHistoricalScore,
  getJaccardIndex,
  getTopNRelatedTickets,
} from "./hybrid-related-tickets";

describe("getCosineSimilarity", () => {
  it("returns 1 for identical vectors", () => {
    expect(getCosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1);
  });

  it("returns 0 for orthogonal vectors", () => {
    expect(getCosineSimilarity([1, 0], [0, 1])).toBe(0);
  });

  it("returns 0 for zero vectors", () => {
    expect(getCosineSimilarity([0, 0], [1, 2])).toBe(0);
  });
});

describe("getJaccardIndex", () => {
  it("returns 1 for identical tag sets", () => {
    expect(getJaccardIndex(["auth", "login"], ["login", "auth"])).toBe(1);
  });

  it("returns 0 for disjoint sets", () => {
    expect(getJaccardIndex(["auth"], ["billing"])).toBe(0);
  });
});

describe("getHistoricalScore", () => {
  it("returns 1 when linked entities overlap", () => {
    expect(getHistoricalScore(["PR-1", "EPIC-9"], ["EPIC-9", "SHA-a1"])).toBe(1);
  });

  it("returns 0 when linked entities do not overlap", () => {
    expect(getHistoricalScore(["PR-1"], ["EPIC-9"])).toBe(0);
  });
});

describe("getTopNRelatedTickets", () => {
  it("weights sum to 1 so the score stays in [0, 1]", () => {
    expect(
      COSINE_WEIGHT + SAME_CATEGORY_WEIGHT + TAG_JACCARD_WEIGHT + HISTORICAL_WEIGHT,
    ).toBeCloseTo(1);
  });

  it("scores a full match on every signal as 1", () => {
    const target = {
      id: "T1",
      category: "Network",
      embedding: [1, 0, 0],
      tags: ["auth", "login"],
      linkedEntities: ["PR-1"],
    };

    const exactMatch = {
      id: "T2",
      category: "Network",
      embedding: [1, 0, 0],
      tags: ["auth", "login"],
      linkedEntities: ["PR-1"],
    };

    const ranked = getTopNRelatedTickets(target, [exactMatch], 1);

    expect(ranked[0].score).toBeCloseTo(1);
  });

  it("scores a match without shared linked entities below 1", () => {
    const target = {
      id: "T1",
      category: "Network",
      embedding: [1, 0, 0],
      tags: ["auth", "login"],
      linkedEntities: [],
    };

    const sameTextAndTags = {
      id: "T2",
      category: "Network",
      embedding: [1, 0, 0],
      tags: ["auth", "login"],
      linkedEntities: [],
    };

    const ranked = getTopNRelatedTickets(target, [sameTextAndTags], 1);

    expect(ranked[0].score).toBeCloseTo(
      COSINE_WEIGHT + SAME_CATEGORY_WEIGHT + TAG_JACCARD_WEIGHT,
    );
  });

  it("ignores the target ticket and ranks by the weighted hybrid score", () => {
    const target = {
      id: "T1",
      category: "Network",
      embedding: [1, 0, 0],
      tags: ["auth", "login"],
      linkedEntities: ["PR-1"],
    };

    const candidates = [
      { id: "T1", category: "Network", embedding: [1, 0, 0], tags: ["auth"], linkedEntities: ["PR-1"] },
      { id: "T2", category: "Network", embedding: [1, 0, 0], tags: ["auth", "login"], linkedEntities: [] },
      { id: "T3", category: "Network", embedding: [0.9, 0.1, 0], tags: ["auth"], linkedEntities: ["EPIC-2"] },
      { id: "T4", category: "Hardware Integration", embedding: [0, 1, 0], tags: ["billing"], linkedEntities: ["EPIC-9"] },
    ];

    const ranked = getTopNRelatedTickets(target, candidates, 3);

    expect(ranked.map((ticket) => ticket.id)).toEqual(["T2", "T3", "T4"]);
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
    expect(ranked[1].score).toBeGreaterThan(ranked[2].score);
  });
});
