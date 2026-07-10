import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Pill, type PillTone } from "./pill";

const ALL_TONES: PillTone[] = [
  "blue",
  "yellow",
  "green",
  "gray",
  "red",
  "orange",
  "violet",
  "amber",
  "emerald",
  "slate",
];

const meta = {
  component: Pill,
  tags: ["ai-generated"],
  args: {
    tone: "blue",
    bordered: false,
    children: "Open",
  },
  argTypes: {
    tone: { control: "select", options: ALL_TONES },
  },
} satisfies Meta<typeof Pill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Bordered: Story = {
  args: { tone: "amber", bordered: true, children: "Active" },
};

export const TicketStatuses: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Pill tone="blue">Open</Pill>
      <Pill tone="yellow">In Progress</Pill>
      <Pill tone="green">Resolved</Pill>
      <Pill tone="gray">Closed</Pill>
    </div>
  ),
};

export const TicketPriorities: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Pill tone="red">Urgent</Pill>
      <Pill tone="orange">High</Pill>
      <Pill tone="yellow">Medium</Pill>
      <Pill tone="gray">Low</Pill>
    </div>
  ),
};

export const AgentWorkloads: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Pill tone="amber" bordered>
        Active
      </Pill>
      <Pill tone="emerald" bordered>
        Caught up
      </Pill>
      <Pill tone="slate" bordered>
        Unassigned
      </Pill>
    </div>
  ),
};

export const AllTones: Story = {
  render: () => (
    <div className="flex max-w-md flex-wrap gap-2">
      {ALL_TONES.map((tone) => (
        <Pill key={tone} tone={tone}>
          {tone}
        </Pill>
      ))}
    </div>
  ),
};
