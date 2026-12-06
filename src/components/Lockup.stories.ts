import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Lockup from "./Lockup.svelte";

const meta = {
  title: "Foundations/Lockup",
  component: Lockup,
} satisfies Meta<typeof Lockup>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The brand's lockup at the head of the operator's console, the drawing for
 * the theme being read and the product's name as its text.
 */
export const AtTheHeadOfTheConsole: Story = {};
