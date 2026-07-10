import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { SearchField } from "../core/search-field";
import { MeterBar } from "./meter-bar";
import { Panel } from "./panel";

const meta = {
  component: Panel,
  tags: ["ai-generated"],
} satisfies Meta<typeof Panel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithTitle: Story = {
  args: {
    title: "Ticket Volume by Status",
    children: (
      <div className="mt-5 space-y-5">
        <MeterBar label="Open" valueText="14 · 41%" widthPercent={41} color="#3b82f6" />
        <MeterBar label="In Progress" valueText="9 · 26%" widthPercent={26} color="#f59e0b" />
        <MeterBar label="Resolved" valueText="8 · 24%" widthPercent={24} color="#10b981" />
        <MeterBar label="Closed" valueText="3 · 9%" widthPercent={9} color="#71717a" />
      </div>
    ),
  },
};

export const FilterBar: Story = {
  args: {
    padding: "sm",
    children: (
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchField
          containerClassName="flex-1"
          placeholder="Search agents by name or email..."
          className="h-9 bg-background text-[13px]"
        />
        <p className="text-xs text-muted-foreground">Showing 6 of 6</p>
      </div>
    ),
  },
};
