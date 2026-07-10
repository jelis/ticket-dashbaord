import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Avatar } from "./avatar";

const meta = {
  component: Avatar,
  tags: ["ai-generated"],
  args: {
    id: 1,
    name: "Ana Silva",
    size: "md",
  },
  argTypes: {
    size: { control: "inline-radio", options: ["xs", "sm", "md"] },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Avatar id={1} name="Ana Silva" size="xs" />
      <Avatar id={1} name="Ana Silva" size="sm" />
      <Avatar id={1} name="Ana Silva" size="md" />
    </div>
  ),
};

export const Unassigned: Story = {
  args: { id: null, name: null },
};

export const DeterministicColors: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      {["Ana Silva", "Ben Carter", "Chloe Nguyen", "Dan Ross", "Eve Moss", "Filip Kral"].map(
        (name, index) => (
          <Avatar key={name} id={index + 1} name={name} size="md" />
        ),
      )}
    </div>
  ),
};
