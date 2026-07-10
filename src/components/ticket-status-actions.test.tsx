import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TicketStatusActions } from "./ticket-status-actions";

describe("TicketStatusActions", () => {
  it("shows only 'Move to In Progress' for an open ticket", () => {
    render(<TicketStatusActions status="open" onTransition={() => {}} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveTextContent("Move to In Progress");
  });

  it("shows only 'Move to Resolved' for an in-progress ticket", () => {
    render(
      <TicketStatusActions status="in_progress" onTransition={() => {}} />,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveTextContent("Move to Resolved");
    expect(
      screen.getByText(
        /add the solution as a comment and mark it as a resolution note/i,
      ),
    ).toBeInTheDocument();
  });

  it("shows only 'Move to Closed' for a resolved ticket", () => {
    render(<TicketStatusActions status="resolved" onTransition={() => {}} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveTextContent("Move to Closed");
  });

  it("shows an assignment hint instead of In Progress for an unassigned open ticket", () => {
    render(
      <TicketStatusActions
        status="open"
        assigneeId={null}
        onTransition={() => {}}
      />,
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(
      screen.getByText(/assign this ticket before moving it to in progress/i),
    ).toBeInTheDocument();
  });

  it("still shows In Progress for an assigned open ticket", () => {
    render(
      <TicketStatusActions
        status="open"
        assigneeId={12}
        onTransition={() => {}}
      />,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveTextContent("Move to In Progress");
  });

  it("shows no buttons for a closed ticket, only an explanation", () => {
    render(<TicketStatusActions status="closed" onTransition={() => {}} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByText(/no further status changes/i)).toBeInTheDocument();
  });

  it("never offers invalid targets like open → resolved", () => {
    render(<TicketStatusActions status="open" assigneeId={1} onTransition={() => {}} />);
    expect(screen.queryByText(/move to resolved/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/move to closed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/move to open/i)).not.toBeInTheDocument();
  });

  it("calls onTransition with the next status when clicked", async () => {
    const user = userEvent.setup();
    const onTransition = vi.fn();
    render(<TicketStatusActions status="open" assigneeId={1} onTransition={onTransition} />);

    await user.click(screen.getByRole("button", { name: /in progress/i }));
    expect(onTransition).toHaveBeenCalledExactlyOnceWith("in_progress");
  });

  it("disables the buttons while a transition is pending", () => {
    render(
      <TicketStatusActions
        status="open"
        assigneeId={1}
        onTransition={() => {}}
        isPending
      />,
    );
    expect(screen.getByRole("button")).toBeDisabled();
  });
});
