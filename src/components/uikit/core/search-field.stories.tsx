import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SearchField } from "./search-field";

const meta = {
  component: SearchField,
  tags: ["ai-generated"],
  args: {
    placeholder: "Search tickets...",
  },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CompactOnCard: Story = {
  args: {
    placeholder: "Search agents by name or email...",
    className: "h-9 bg-card text-[13px]",
  },
};

export const Disabled: Story = {
  args: { disabled: true },
};
