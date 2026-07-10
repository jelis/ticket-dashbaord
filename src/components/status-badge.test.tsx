import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PriorityBadge } from "./priority-badge";
import { StatusBadge } from "./status-badge";

describe("StatusBadge", () => {
  it.each([
    ["open", "Open", "blue"],
    ["in_progress", "In Progress", "yellow"],
    ["resolved", "Resolved", "green"],
    ["closed", "Closed", "gray"],
  ] as const)(
    "renders %s with the label %s and %s color classes",
    (status, label, color) => {
      render(<StatusBadge status={status} />);
      const badge = screen.getByTestId("status-badge");
      expect(badge).toHaveTextContent(label);
      expect(badge).toHaveAttribute("data-status", status);
      expect(badge.className).toContain(color);
    },
  );
});

describe("PriorityBadge", () => {
  it.each([
    ["urgent", "Urgent", "red"],
    ["high", "High", "orange"],
    ["medium", "Medium", "yellow"],
    ["low", "Low", "gray"],
  ] as const)(
    "renders %s with the label %s and %s color classes",
    (priority, label, color) => {
      render(<PriorityBadge priority={priority} />);
      const badge = screen.getByTestId("priority-badge");
      expect(badge).toHaveTextContent(label);
      expect(badge).toHaveAttribute("data-priority", priority);
      expect(badge.className).toContain(color);
    },
  );
});
