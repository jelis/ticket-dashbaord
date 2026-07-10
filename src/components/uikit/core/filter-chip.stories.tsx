import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { FilterChip } from "./filter-chip";

const meta = {
  component: FilterChip,
  tags: ["ai-generated"],
  args: {
    active: false,
    onClick: () => {},
    children: "Software Bug",
  },
} satisfies Meta<typeof FilterChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inactive: Story = {};

export const Active: Story = {
  args: { active: true },
};

export const WithColorBar: Story = {
  args: { colorClassName: "bg-red-500" },
};

const CATEGORIES = [
  { label: "Software Bug", color: "bg-red-500" },
  { label: "Update Issue", color: "bg-yellow-500" },
  { label: "User Access", color: "bg-purple-500" },
  { label: "Network", color: "bg-blue-500" },
  { label: "Hardware Integration", color: "bg-orange-500" },
];

export const CategoryFilterRow: Story = {
  render: () => {
    const [selected, setSelected] = useState("all");
    return (
      <div className="flex flex-wrap gap-2">
        <FilterChip active={selected === "all"} onClick={() => setSelected("all")}>
          All categories
        </FilterChip>
        {CATEGORIES.map((category) => (
          <FilterChip
            key={category.label}
            active={selected === category.label}
            onClick={() => setSelected(category.label)}
            colorClassName={category.color}
          >
            {category.label}
          </FilterChip>
        ))}
      </div>
    );
  },
};
