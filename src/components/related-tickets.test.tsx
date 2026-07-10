import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const useRelatedTicketsMock = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/use-tickets", () => ({
  useRelatedTickets: useRelatedTicketsMock,
}));

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { RelatedTickets } from "./related-tickets";

function createRelatedTicket(id: number) {
  return {
    id,
    title: "Database timeout on dashboard load",
    status: "resolved" as const,
    priority: "high" as const,
    category: "Software Bug",
    createdAt: "2026-07-12T12:00:00.000Z",
    sameCategory: true,
    tagOverlapRatio: 0.5,
    score: 0.8,
    solution: "Restarted the worker and cleared the queue.",
    solutionAuthorId: 99,
  };
}

function createUnsolvedRelatedTicket(id: number) {
  return {
    ...createRelatedTicket(id),
    solution: null,
    solutionAuthorId: null,
  };
}

describe("RelatedTickets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useRelatedTicketsMock.mockImplementation((_ticketId: number, n: number) => {
      return {
        data:
          n === 5
            ? [createRelatedTicket(9)]
            : [createUnsolvedRelatedTicket(7)],
        isPending: false,
        isError: false,
        isFetching: false,
        refetch: vi.fn(),
      };
    });
  });

  it("lets the user choose how many related tickets to load", async () => {
    const user = userEvent.setup();
    render(<RelatedTickets ticketId={42} />);

    const input = screen.getByLabelText(/how many related tickets do you want to see/i);
    expect(input).toHaveValue(3);

    await user.clear(input);
    await user.type(input, "5");
    await user.click(screen.getByRole("button", { name: /search/i }));

    expect(useRelatedTicketsMock).toHaveBeenLastCalledWith(42, 5);
    expect(
      await screen.findByText(/database timeout on dashboard load/i),
    ).toBeInTheDocument();
  });

  it("re-runs the current search when the number stays the same", async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    useRelatedTicketsMock.mockReturnValue({
      data: [],
      isPending: false,
      isError: false,
      isFetching: false,
      refetch,
    });

    render(<RelatedTickets ticketId={42} />);

    await user.click(screen.getByRole("button", { name: /search/i }));

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("marks tickets without a solution as similar but no solution yet", () => {
    render(<RelatedTickets ticketId={42} />);

    expect(
      screen.getByText(/similar, no solution yet/i),
    ).toBeInTheDocument();
  });

  it("shows solved related tickets first when any exist", () => {
    useRelatedTicketsMock.mockReturnValueOnce({
      data: [
        createUnsolvedRelatedTicket(7),
        createRelatedTicket(8),
        createUnsolvedRelatedTicket(9),
      ],
      isPending: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    render(<RelatedTickets ticketId={42} />);

    expect(screen.getByText(/database timeout on dashboard load/i)).toBeInTheDocument();
    expect(screen.queryByText(/similar, no solution yet/i)).not.toBeInTheDocument();
  });
});
