import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Plus } from "lucide-react";

import { UiButton } from "../core/button";
import { EmptyState } from "./empty-state";

const meta = {
  component: EmptyState,
  tags: ["ai-generated"],
  args: {
    title: "No matching agents",
    description: "Try a different search term or clear the workload filter.",
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TitleOnly: Story = {
  args: { title: "No tickets", description: undefined },
};

export const WithAction: Story = {
  args: {
    title: "No tickets yet",
    description: "Create the first ticket to get the board going.",
    action: (
      <UiButton>
        <Plus className="size-4" aria-hidden />
        New Ticket
      </UiButton>
    ),
  },
};
