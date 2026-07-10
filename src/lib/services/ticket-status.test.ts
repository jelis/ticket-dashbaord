import { describe, expect, it } from "vitest";

import { TICKET_STATUSES, type TicketStatus } from "@/lib/constants";
import {
  checkStatusChange,
  getValidNextStatuses,
  isValidTransition,
  STATUS_TRANSITIONS,
} from "./ticket-status";

const VALID_TRANSITIONS: Array<[TicketStatus, TicketStatus]> = [
  ["open", "in_progress"],
  ["in_progress", "resolved"],
  ["resolved", "closed"],
];

describe("STATUS_TRANSITIONS", () => {
  it("defines the strictly linear lifecycle", () => {
    expect(STATUS_TRANSITIONS).toEqual({
      open: ["in_progress"],
      in_progress: ["resolved"],
      resolved: ["closed"],
      closed: [],
    });
  });
});

describe("isValidTransition", () => {
  it.each(VALID_TRANSITIONS)("allows %s → %s", (from, to) => {
    expect(isValidTransition(from, to)).toBe(true);
  });

  it("rejects every transition that is not on the lifecycle path", () => {
    const validSet = new Set(
      VALID_TRANSITIONS.map(([from, to]) => `${from}->${to}`),
    );
    for (const from of TICKET_STATUSES) {
      for (const to of TICKET_STATUSES) {
        if (!validSet.has(`${from}->${to}`)) {
          expect(isValidTransition(from, to), `${from} → ${to}`).toBe(false);
        }
      }
    }
  });
});

describe("getValidNextStatuses", () => {
  it("returns the single next status for non-terminal states", () => {
    expect(getValidNextStatuses("open")).toEqual(["in_progress"]);
    expect(getValidNextStatuses("open", null)).toEqual([]);
    expect(getValidNextStatuses("open", 7)).toEqual(["in_progress"]);
    expect(getValidNextStatuses("in_progress")).toEqual(["resolved"]);
    expect(getValidNextStatuses("resolved")).toEqual(["closed"]);
  });

  it("returns nothing for the terminal closed state", () => {
    expect(getValidNextStatuses("closed")).toEqual([]);
  });
});

describe("checkStatusChange", () => {
  it.each(VALID_TRANSITIONS)(
    "allows %s → %s when a resolution note exists",
    (from, to) => {
      expect(checkStatusChange(from, to, 1)).toEqual({ allowed: true });
    },
  );

  it("rejects skipping a lifecycle step (open → resolved)", () => {
    const result = checkStatusChange("open", "resolved", 5);
    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.reason).toMatch(/invalid status transition/i);
    }
  });

  it("rejects moving backwards (resolved → in_progress)", () => {
    expect(checkStatusChange("resolved", "in_progress", 5).allowed).toBe(false);
  });

  it("rejects any change out of closed", () => {
    for (const to of TICKET_STATUSES.filter((status) => status !== "closed")) {
      const result = checkStatusChange("closed", to, 5);
      expect(result.allowed).toBe(false);
      if (!result.allowed) {
        expect(result.reason).toMatch(/terminal/i);
      }
    }
  });

  it("rejects a no-op transition to the same status", () => {
    for (const status of TICKET_STATUSES) {
      expect(checkStatusChange(status, status, 5).allowed).toBe(false);
    }
  });

  it("blocks resolving a ticket without a resolution note", () => {
    const result = checkStatusChange("in_progress", "resolved", 0);
    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.reason).toMatch(/resolution note/i);
    }
  });

  it("allows resolving once a resolution note exists", () => {
    expect(checkStatusChange("in_progress", "resolved", 1)).toEqual({
      allowed: true,
    });
  });

  it("rejects moving an unassigned open ticket to in progress", () => {
    const result = checkStatusChange("open", "in_progress", 0, null);
    expect(result.allowed).toBe(false);
    if (!result.allowed) {
      expect(result.reason).toMatch(/assign the ticket/i);
    }
  });

  it("allows moving an assigned open ticket to in progress", () => {
    expect(checkStatusChange("open", "in_progress", 0, 7)).toEqual({
      allowed: true,
    });
  });

  it("does not apply the comment rule to other transitions", () => {
    expect(checkStatusChange("open", "in_progress", 0)).toEqual({
      allowed: true,
    });
    expect(checkStatusChange("resolved", "closed", 0)).toEqual({
      allowed: true,
    });
  });
});
