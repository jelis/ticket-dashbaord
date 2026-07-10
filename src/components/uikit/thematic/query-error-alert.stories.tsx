import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { QueryErrorAlert } from "./query-error-alert";

const meta = {
  component: QueryErrorAlert,
  tags: ["ai-generated"],
  args: {
    title: "Failed to load agents",
    message: "Network request failed. Check your connection and try again.",
  },
} satisfies Meta<typeof QueryErrorAlert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithRetry: Story = {
  args: { onRetry: () => {} },
};

export const WithoutRetry: Story = {};
