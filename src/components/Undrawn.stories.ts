import type { Meta, StoryObj } from "@storybook/svelte-vite";
import { createRawSnippet } from "svelte";
import Undrawn from "./Undrawn.svelte";

const meta = {
  title: "Foundations/Undrawn",
  component: Undrawn,
} satisfies Meta<typeof Undrawn>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A part of the page that could not be drawn, said in its own place. */
export const CouldNotBeDrawn: Story = {
  args: {
    children: createRawSnippet(() => ({
      render: () => {
        throw new Error("a story of a part that fails");
      },
    })),
  },
};
