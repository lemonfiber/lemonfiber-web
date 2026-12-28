import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Away from "./Away.svelte";

const meta = {
  title: "Surfaces/Away",
  component: Away,
} satisfies Meta<typeof Away>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A household member at one of the console's addresses. Nothing the console
 * draws is asked for, and what is theirs is in the menu.
 */
export const NotTheirs: Story = {};
