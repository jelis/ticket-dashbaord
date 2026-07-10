import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fireEvent, fn } from "storybook/test";

import { TicketCard } from "./ticket-card";
import type { Ticket } from "@/lib/types";

const baseTicket: Ticket = {
  id: 42,
  title: "Login page throws 500 after password reset",
  description: "Users report a server error when signing in after resetting their password.",
  status: "open",
  priority: "urgent",
  category: "Software Bug",
  requesterId: 2,
  assigneeId: 1,
  createdAt: "2026-07-01T09:00:00.000Z",
  updatedAt: "2026-07-10T14:30:00.000Z",
  tags: ["auth", "regression"],
  requester: { id: 2, name: "Ben Carter", email: "ben@company.com" },
  assignee: { id: 1, name: "Ana Silva", email: "ana@company.com" },
  commentCount: 3,
};

const meta = {
  component: TicketCard,
  tags: ["ai-generated"],
  args: { ticket: baseTicket },
  decorators: [
    (Story) => (
      <div className="max-w-xs">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TicketCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Assigned: Story = {};

export const Unassigned: Story = {
  args: {
    ticket: {
      ...baseTicket,
      id: 43,
      title: "VPN drops every 20 minutes on the Berlin office network",
      category: "Network",
      priority: "medium",
      assigneeId: null,
      assignee: null,
    },
  },
};

export const Suggested: Story = {
  args: {
    ticket: {
      ...baseTicket,
      id: 44,
      title: "Badge reader not syncing with access directory",
      category: "User Access",
      priority: "high",
      assigneeId: null,
      assignee: null,
      suggestedForMe: true,
    },
  },
};

export const Dragging: Story = {
  args: { draggable: true, isDragging: true },
  play: async ({ canvas }) => {
    const card = canvas.getByText(baseTicket.title);
    const dataTransfer = new DataTransfer();

    await fireEvent.dragStart(card, { dataTransfer });
    await fireEvent.dragEnd(card, { dataTransfer });
  },
};

export const UnknownCategory: Story = {
  args: {
    ticket: {
      ...baseTicket,
      id: 45,
      title: "Ticket imported from the legacy help desk",
      category: "Legacy Import",
    },
  },
};

export const DragInteraction: Story = {
  args: {
    draggable: true,
    onDragStart: fn(),
    onDragEnd: fn(),
  },
  play: async ({ args, canvas }) => {
    const card = canvas.getByText(baseTicket.title);
    const dataTransfer = new DataTransfer();

    await fireEvent.dragStart(card, { dataTransfer });
    await expect(args.onDragStart).toHaveBeenCalledWith(baseTicket.id);

    await fireEvent.dragEnd(card, { dataTransfer });
    await expect(args.onDragEnd).toHaveBeenCalled();
  },
};

export const NotDraggable: Story = {
  args: {
    draggable: false,
    onDragStart: fn(),
    onDragEnd: fn(),
  },
  play: async ({ args, canvas }) => {
    const card = canvas.getByText(baseTicket.title);
    const dataTransfer = new DataTransfer();

    await fireEvent.dragStart(card, { dataTransfer });
    await fireEvent.dragEnd(card, { dataTransfer });

    await expect(args.onDragStart).not.toHaveBeenCalled();
    await expect(args.onDragEnd).not.toHaveBeenCalled();
  },
};
