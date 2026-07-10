import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { StatCard } from "./stat-card";

const meta = {
  component: StatCard,
  tags: ["ai-generated"],
  args: {
    label: "Total Tickets",
    value: 34,
  },
} satisfies Meta<typeof StatCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Static: Story = {};

export const WithDescription: Story = {
  args: {
    label: "Active",
    value: 4,
    description: "Has open tickets",
  },
};

export const SelectableGrid: Story = {
  render: () => {
    const [selected, setSelected] = useState("all");
    const filters = [
      { value: "all", label: "All agents", count: 6, description: "Every support agent" },
      { value: "active", label: "Active", count: 4, description: "Has open tickets" },
      { value: "caught_up", label: "Caught up", count: 1, description: "No open tickets" },
      { value: "unassigned", label: "Unassigned", count: 1, description: "No tickets yet" },
    ];
    return (
      <div className="grid max-w-3xl gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {filters.map((filter) => (
          <StatCard
            key={filter.value}
            label={filter.label}
            value={filter.count}
            description={filter.description}
            selected={selected === filter.value}
            onClick={() => setSelected(filter.value)}
          />
        ))}
      </div>
    );
  },
};

export const MetricsRow: Story = {
  render: () => (
    <div className="grid max-w-3xl gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Total Tickets" value="34" />
      <StatCard label="Open Backlog" value="23" />
      <StatCard label="Resolution Rate" value="32%" />
      <StatCard label="Urgent Open" value="5" />
    </div>
  ),
};
