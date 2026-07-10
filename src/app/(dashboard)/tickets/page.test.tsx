import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const useAuthMock = vi.hoisted(() => vi.fn());
const useTicketsMock = vi.hoisted(() => vi.fn());
const useAgentsMock = vi.hoisted(() => vi.fn());
const useMoveTicketStatusMock = vi.hoisted(() => vi.fn());

vi.mock("@/components/auth-provider", () => ({
  useAuth: useAuthMock,
}));

vi.mock("@/components/new-ticket-dialog", () => ({
  NewTicketDialog: () => null,
}));

vi.mock("@/hooks/use-agents", () => ({
  useAgents: useAgentsMock,
}));

vi.mock("@/hooks/use-tickets", () => ({
  useMoveTicketStatus: useMoveTicketStatusMock,
  useTickets: useTicketsMock,
}));

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import TicketsPage from "./page";

describe("TicketsPage", () => {
  it("passes the selected status filter to the tickets query", async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();

    useAuthMock.mockReturnValue({
      canCreateTicket: false,
      canManage: false,
      user: { id: 1, role: "agent" },
    });
    useAgentsMock.mockReturnValue({ data: [], isPending: false });
    useMoveTicketStatusMock.mockReturnValue({ mutate });
    useTicketsMock.mockReturnValue({
      data: [],
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    render(<TicketsPage />);

    await user.click(screen.getByLabelText(/filter by status/i));
    await user.click(screen.getByRole("option", { name: /resolved/i }));

    expect(useTicketsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "resolved" }),
    );
  });
});