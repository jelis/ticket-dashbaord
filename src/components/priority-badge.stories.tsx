import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { PriorityBadge } from "./priority-badge";
import { TICKET_PRIORITIES } from "@/lib/constants";

const meta = {
  component: PriorityBadge,
  tags: ["ai-generated"],
  args: { priority: "urgent" },
  argTypes: {
    priority: { control: "inline-radio", options: [...TICKET_PRIORITIES] },
  },
} satisfies Meta<typeof PriorityBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllPriorities: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {[...TICKET_PRIORITIES].reverse().map((priority) => (
        <PriorityBadge key={priority} priority={priority} />
      ))}
    </div>
  ),
};
