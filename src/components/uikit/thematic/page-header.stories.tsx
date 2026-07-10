import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { UserPlus } from "lucide-react";

import { UiButton } from "../core/button";
import { PageHeader } from "./page-header";

const meta = {
  component: PageHeader,
  tags: ["ai-generated"],
  args: {
    title: "Agents",
  },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TitleOnly: Story = {};

export const WithDescription: Story = {
  args: {
    description:
      "Search by name or email, then narrow the list to active, caught-up, or unassigned agents.",
  },
};

export const WithAction: Story = {
  args: {
    description:
      "Search by name or email, then narrow the list to active, caught-up, or unassigned agents.",
    actions: (
      <UiButton>
        <UserPlus className="size-4" aria-hidden />
        Add Agent
      </UiButton>
    ),
  },
};
