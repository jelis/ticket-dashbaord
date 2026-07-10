import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { Dropdown, type DropdownProps } from "./dropdown";

const meta = {
  component: Dropdown,
  tags: ["ai-generated"],
  decorators: [
    (Story) => (
      <div className="max-w-xs">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Dropdown>;

export default meta;
type Story = StoryObj<typeof meta>;

function ControlledDropdown(props: Omit<DropdownProps, "value" | "onValueChange"> & { initialValue: string }) {
  const [value, setValue] = useState(props.initialValue);
  return <Dropdown {...props} value={value} onValueChange={setValue} />;
}

export const StatusFilter: Story = {
  args: { value: "all", onValueChange: () => {}, options: [] },
  render: () => (
    <ControlledDropdown
      initialValue="all"
      ariaLabel="Filter by status"
      placeholder="All statuses"
      options={[
        { value: "all", label: "All" },
        { value: "open", label: "Open" },
        { value: "in_progress", label: "In Progress" },
        { value: "resolved", label: "Resolved" },
        { value: "closed", label: "Closed" },
      ]}
    />
  ),
};

export const Grouped: Story = {
  args: { value: "queue", onValueChange: () => {}, options: [] },
  render: () => (
    <ControlledDropdown
      initialValue="queue"
      ariaLabel="Filter by assignee"
      placeholder="All tickets"
      options={[
        {
          label: "Quick filters",
          options: [
            { value: "queue", label: "My tickets + unassigned" },
            { value: "all", label: "All tickets" },
            { value: "mine", label: "My tickets" },
            { value: "unassigned", label: "Unassigned" },
          ],
        },
        {
          label: "People",
          options: [
            { value: "agent:1", label: "Ana Silva" },
            { value: "agent:2", label: "Ben Carter" },
            { value: "agent:3", label: "Chloe Nguyen" },
          ],
        },
      ]}
    />
  ),
};

export const Disabled: Story = {
  args: {
    value: "open",
    onValueChange: () => {},
    disabled: true,
    options: [{ value: "open", label: "Open" }],
  },
};
