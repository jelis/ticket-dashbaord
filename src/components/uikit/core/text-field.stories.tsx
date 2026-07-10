import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { TextareaField, TextField } from "./text-field";

const meta = {
  component: TextField,
  tags: ["ai-generated"],
  args: {
    label: "Name",
    placeholder: "Jane Doe",
  },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithHint: Story = {
  args: {
    label: "Email",
    type: "email",
    placeholder: "jane@company.com",
    hint: "Used for ticket notifications.",
  },
};

export const WithError: Story = {
  args: {
    label: "Email",
    type: "email",
    defaultValue: "not-an-email",
    error: "Enter a valid email address.",
  },
};

export const Disabled: Story = {
  args: {
    label: "Name",
    defaultValue: "Jane Doe",
    disabled: true,
  },
};

export const Textarea: Story = {
  render: () => (
    <TextareaField
      label="Description"
      placeholder="Describe the issue…"
      hint="Include steps to reproduce if possible."
    />
  ),
};

export const TextareaWithError: Story = {
  render: () => (
    <TextareaField
      label="Description"
      defaultValue="Too short"
      error="Description must be at least 20 characters."
    />
  ),
};
