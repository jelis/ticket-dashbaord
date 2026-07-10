import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CommentForm } from "./comment-form";

const agents = [
  { id: 1, name: "Ava Martinez", email: "ava@supportdesk.dev" },
  { id: 2, name: "Ben Okafor", email: "ben@supportdesk.dev" },
];

describe("CommentForm", () => {
  it("blocks submission and shows an inline error when the comment is empty", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentForm agents={agents} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: /add comment/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/comment cannot be empty/i),
    ).toBeInTheDocument();
  });

  it("blocks whitespace-only comments", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentForm agents={agents} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/comment/i, { selector: "textarea" }), "   ");
    await user.click(screen.getByRole("button", { name: /add comment/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/comment cannot be empty/i),
    ).toBeInTheDocument();
  });

  it("submits a valid comment without an author as anonymous", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentForm agents={agents} onSubmit={onSubmit} />);

    await user.type(
      screen.getByLabelText(/comment/i, { selector: "textarea" }),
      "The fix has been deployed.",
    );
    await user.click(screen.getByRole("button", { name: /add comment/i }));

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      body: "The fix has been deployed.",
      authorId: null,
      isResolutionNote: false,
    });
  });

  it("marks a comment as a resolution note when checked", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentForm agents={agents} onSubmit={onSubmit} />);

    await user.type(
      screen.getByLabelText(/comment/i, { selector: "textarea" }),
      "The root cause was fixed in production.",
    );
    await user.click(screen.getByRole("checkbox", { name: /resolution note/i }));
    await user.click(screen.getByRole("button", { name: /add comment/i }));

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      body: "The root cause was fixed in production.",
      authorId: null,
      isResolutionNote: true,
    });
  });

  it("disables the submit button while the mutation is pending", () => {
    render(<CommentForm agents={agents} onSubmit={() => {}} isPending />);
    expect(
      screen.getByRole("button", { name: /add comment/i }),
    ).toBeDisabled();
  });
});
