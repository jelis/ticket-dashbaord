import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CommentForm } from "./comment-form";

describe("CommentForm", () => {
  it("blocks submission and shows an inline error when the comment is empty", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: /add comment/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/comment cannot be empty/i),
    ).toBeInTheDocument();
  });

  it("blocks whitespace-only comments", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/comment/i, { selector: "textarea" }), "   ");
    await user.click(screen.getByRole("button", { name: /add comment/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/comment cannot be empty/i),
    ).toBeInTheDocument();
  });

  it("submits a valid comment", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentForm onSubmit={onSubmit} />);

    await user.type(
      screen.getByLabelText(/comment/i, { selector: "textarea" }),
      "The fix has been deployed.",
    );
    await user.click(screen.getByRole("button", { name: /add comment/i }));

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      body: "The fix has been deployed.",
      isResolutionNote: false,
    });
  });

  it("marks a comment as a resolution note when checked", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentForm onSubmit={onSubmit} />);

    await user.type(
      screen.getByLabelText(/comment/i, { selector: "textarea" }),
      "The root cause was fixed in production.",
    );
    await user.click(screen.getByRole("checkbox", { name: /resolution note/i }));
    await user.click(screen.getByRole("button", { name: /add comment/i }));

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      body: "The root cause was fixed in production.",
      isResolutionNote: true,
    });
  });

  it("disables the submit button while the mutation is pending", () => {
    render(<CommentForm onSubmit={() => {}} isPending />);
    expect(
      screen.getByRole("button", { name: /add comment/i }),
    ).toBeDisabled();
  });
});
