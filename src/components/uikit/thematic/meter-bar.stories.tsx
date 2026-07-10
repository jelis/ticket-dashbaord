import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { MeterBar } from "./meter-bar";

const meta = {
  component: MeterBar,
  tags: ["ai-generated"],
  args: {
    label: "Open",
    valueText: "14 · 41%",
    widthPercent: 41,
    color: "#3b82f6",
  },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MeterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutTrack: Story = {
  args: {
    label: "Software Bug",
    valueText: "9 · 26%",
    widthPercent: 100,
    color: "#ef4444",
    showTrack: false,
  },
};

export const ZeroValue: Story = {
  args: { label: "Closed", valueText: "0 · 0%", widthPercent: 0, color: "#71717a" },
};

export const Distribution: Story = {
  render: () => (
    <div className="max-w-md space-y-5">
      <MeterBar label="Open" valueText="14 · 41%" widthPercent={41} color="#3b82f6" />
      <MeterBar label="In Progress" valueText="9 · 26%" widthPercent={26} color="#f59e0b" />
      <MeterBar label="Resolved" valueText="8 · 24%" widthPercent={24} color="#10b981" />
      <MeterBar label="Closed" valueText="3 · 9%" widthPercent={9} color="#71717a" />
    </div>
  ),
};
