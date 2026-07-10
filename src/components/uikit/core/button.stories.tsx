import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Plus, UserPlus } from "lucide-react";
import { expect } from "storybook/test";

import { UiButton } from "./button";

const meta = {
  component: UiButton,
  tags: ["ai-generated"],
  args: {
    children: "Button",
    variant: "accent",
    loading: false,
    disabled: false,
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["accent", "outline", "ghost", "destructive", "secondary", "link"],
    },
  },
} satisfies Meta<typeof UiButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Accent: Story = {
  args: { children: "New Ticket" },
};

export const WithIcon: Story = {
  render: (args) => (
    <UiButton {...args}>
      <Plus className="size-4" aria-hidden />
      New Ticket
    </UiButton>
  ),
};

export const Loading: Story = {
  args: { children: "Saving…", loading: true },
};

export const Outline: Story = {
  args: { variant: "outline", children: "Cancel" },
};

export const Ghost: Story = {
  args: { variant: "ghost", children: "Dismiss" },
};

export const Destructive: Story = {
  args: { variant: "destructive", children: "Delete agent" },
};

export const CssCheck: Story = {
  args: { children: "Submit" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: /submit/i });

    await expect(getComputedStyle(button).backgroundColor).toBe(
      "oklch(0.541 0.281 293.009)",
    );
  },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <UiButton>
        <UserPlus className="size-4" aria-hidden />
        Add Agent
      </UiButton>
      <UiButton variant="outline">Outline</UiButton>
      <UiButton variant="secondary">Secondary</UiButton>
      <UiButton variant="ghost">Ghost</UiButton>
      <UiButton variant="destructive">Destructive</UiButton>
      <UiButton variant="link">Link</UiButton>
      <UiButton loading>Loading</UiButton>
      <UiButton disabled>Disabled</UiButton>
    </div>
  ),
};
