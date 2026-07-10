import { describe, expect, it } from "vitest";

import type { UpdateTicketInput } from "@/lib/validations/ticket";

import { isAssignmentOnlyUpdate } from "./tickets";

describe("isAssignmentOnlyUpdate", () => {
  it("accepts payloads that only change assigneeId", () => {
    const update: UpdateTicketInput = { assigneeId: 3 };
    const cleared: UpdateTicketInput = { assigneeId: null };

    expect(isAssignmentOnlyUpdate(update)).toBe(true);
    expect(isAssignmentOnlyUpdate(cleared)).toBe(true);
  });

  it("rejects payloads that try to change other ticket fields", () => {
    const withPriority = { assigneeId: 3, priority: "high" } as UpdateTicketInput;
    const titleOnly = { title: "Updated title" } as UpdateTicketInput;

    expect(isAssignmentOnlyUpdate(withPriority)).toBe(false);
    expect(isAssignmentOnlyUpdate(titleOnly)).toBe(false);
  });
});