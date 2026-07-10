import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { StatusBadge } from "./status-badge";
import { TICKET_STATUSES } from "@/lib/constants";

const meta = {
  component: StatusBadge,
  tags: ["ai-generated"],
  args: { status: "open" },
  argTypes: {
    status: { control: "inline-radio", options: [...TICKET_STATUSES] },
  },
} satisfies Meta<typeof StatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllStatuses: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {TICKET_STATUSES.map((status) => (
        <StatusBadge key={status} status={status} />
      ))}
    </div>
  ),
};
