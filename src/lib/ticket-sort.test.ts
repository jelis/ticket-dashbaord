import { describe, expect, it } from "vitest";

import type { TicketPriority } from "@/lib/constants";
import type { TicketListItemDTO } from "@/lib/types";

import { compareQueueTickets } from "./ticket-sort";

const ME = 7;

function ticket(overrides: {
  id: number;
  assigneeId?: number | null;
  priority?: TicketPriority;
  createdAt?: string;
  suggestedForMe?: boolean;
}): TicketListItemDTO {
  return {
    id: overrides.id,
    title: `Ticket ${overrides.id}`,
    description: "",
    status: "open",
    priority: overrides.priority ?? "medium",
    category: "emr",
    requesterId: 1,
    assigneeId: overrides.assigneeId ?? null,
    createdAt: overrides.createdAt ?? "2026-07-01T00:00:00.000Z",
    updatedAt: overrides.createdAt ?? "2026-07-01T00:00:00.000Z",
    tags: [],
    requester: { id: 1, name: "Requester", email: "requester@example.com" },
    assignee: null,
    commentCount: 0,
    suggestedForMe: overrides.suggestedForMe,
  };
}

function sortIds(tickets: TicketListItemDTO[]): number[] {
  return [...tickets]
    .sort((left, right) => compareQueueTickets(left, right, ME))
    .map((item) => item.id);
}

describe("compareQueueTickets", () => {
  it("puts my tickets first, then suggested unassigned, then the rest", () => {
    const ordered = sortIds([
      ticket({ id: 1, assigneeId: null }),
      ticket({ id: 2, assigneeId: null, suggestedForMe: true }),
      ticket({ id: 3, assigneeId: ME }),
      ticket({ id: 4, assigneeId: 99 }),
    ]);
    expect(ordered).toEqual([3, 2, 1, 4]);
  });

  it("sorts urgent before low within the same rank", () => {
    const ordered = sortIds([
      ticket({ id: 1, assigneeId: ME, priority: "low" }),
      ticket({ id: 2, assigneeId: ME, priority: "urgent" }),
      ticket({ id: 3, assigneeId: ME, priority: "high" }),
      ticket({ id: 4, assigneeId: ME, priority: "medium" }),
    ]);
    expect(ordered).toEqual([2, 3, 4, 1]);
  });

  it("prefers a suggested ticket over a more urgent unsuggested one", () => {
    const ordered = sortIds([
      ticket({ id: 1, assigneeId: null, priority: "urgent" }),
      ticket({
        id: 2,
        assigneeId: null,
        priority: "low",
        suggestedForMe: true,
      }),
    ]);
    expect(ordered).toEqual([2, 1]);
  });

  it("ignores the suggestion flag once the ticket is assigned to someone else", () => {
    const ordered = sortIds([
      ticket({ id: 1, assigneeId: 99, suggestedForMe: true }),
      ticket({ id: 2, assigneeId: null }),
    ]);
    // Both fall into the last rank; newer/equal timestamps keep input order stable,
    // so priority and createdAt decide — here they tie, so compare returns 0.
    expect(
      compareQueueTickets(
        ticket({ id: 1, assigneeId: 99, suggestedForMe: true }),
        ticket({ id: 2, assigneeId: null }),
        ME,
      ),
    ).toBe(0);
    expect(ordered).toHaveLength(2);
  });

  it("falls back to newest-first within the same priority", () => {
    const ordered = sortIds([
      ticket({ id: 1, assigneeId: ME, createdAt: "2026-07-01T00:00:00.000Z" }),
      ticket({ id: 2, assigneeId: ME, createdAt: "2026-07-05T00:00:00.000Z" }),
    ]);
    expect(ordered).toEqual([2, 1]);
  });
});
