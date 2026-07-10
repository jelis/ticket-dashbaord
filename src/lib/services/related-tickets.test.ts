import { vi, describe, expect, it, beforeEach } from "vitest";

const findFirstMock = vi.hoisted(() => vi.fn());
const findManyMock = vi.hoisted(() => vi.fn());

vi.mock("@/db", () => ({
  db: {
    query: {
      tickets: {
        findFirst: findFirstMock,
        findMany: findManyMock,
      },
    },
  },
}));

const { findRelatedTickets } = await import("./related-tickets");

describe("findRelatedTickets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the top hybrid-scored tickets and skips the source ticket", async () => {
    findFirstMock.mockResolvedValue({
      id: 1,
      title: "VPN login fails",
      description: "Users cannot log in to VPN after the latest change",
      category: "Network",
      tags: [{ tag: "vpn" }, { tag: "auth" }],
      comments: [{ id: 11, authorId: 7, body: "Related to PR-123", isResolutionNote: true, createdAt: new Date("2026-07-01T09:00:00.000Z") }],
    });

    findManyMock.mockResolvedValue([
      {
        id: 1,
        title: "VPN login fails",
        description: "Users cannot log in to VPN after the latest change",
        status: "open",
        priority: "high",
        category: "Network",
        createdAt: new Date("2026-07-01T10:00:00.000Z"),
        tags: [{ tag: "vpn" }, { tag: "auth" }],
        comments: [{ body: "Related to PR-123" }],
      },
      {
        id: 2,
        title: "VPN authentication failure",
        description: "Login to the VPN breaks after auth changes",
        status: "open",
        priority: "high",
        category: "Network",
        createdAt: new Date("2026-07-02T10:00:00.000Z"),
        tags: [{ tag: "vpn" }, { tag: "auth" }],
        comments: [
          { id: 21, authorId: 9, body: "Unrelated note", isResolutionNote: false, createdAt: new Date("2026-07-02T09:30:00.000Z") },
          { id: 22, authorId: 12, body: "Resolved by restarting the VPN service", isResolutionNote: true, createdAt: new Date("2026-07-02T09:45:00.000Z") },
          { id: 23, authorId: 12, body: "See PR-123", isResolutionNote: false, createdAt: new Date("2026-07-02T09:50:00.000Z") },
        ],
      },
      {
        id: 3,
        title: "VPN login issue",
        description: "Users cannot access VPN login",
        status: "open",
        priority: "medium",
        category: "Network",
        createdAt: new Date("2026-07-03T10:00:00.000Z"),
        tags: [{ tag: "vpn" }],
        comments: [{ id: 31, authorId: 14, body: "No resolution note", isResolutionNote: false, createdAt: new Date("2026-07-03T09:00:00.000Z") }],
      },
      {
        id: 4,
        title: "Printer jam in office",
        description: "Printer issue unrelated to VPN",
        status: "open",
        priority: "low",
        category: "Hardware Integration",
        createdAt: new Date("2026-07-04T10:00:00.000Z"),
        tags: [{ tag: "printer" }],
        comments: [],
      },
    ]);

    const results = await findRelatedTickets(9, 1, 2);

    expect(results).not.toBeNull();
    expect(results?.map((ticket) => ticket.id)).toEqual([2, 3]);
    expect(results?.[0].score).toBeGreaterThan(results?.[1].score ?? 0);
    expect(results?.[0].createdAt).toBe("2026-07-02T10:00:00.000Z");
    expect(results?.[0].sameCategory).toBe(true);
    expect(results?.[0].tagOverlapRatio).toBeGreaterThan(0);
    expect(results?.[0].solution).toBe("Resolved by restarting the VPN service");
    expect(results?.[0].solutionAuthorId).toBe(12);
  });
});
