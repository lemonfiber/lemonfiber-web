import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Unloaded from "./Unloaded.svelte";

const meta = {
  title: "Surfaces/Unloaded",
  component: Unloaded,
  args: { onagain: () => undefined },
} satisfies Meta<typeof Unloaded>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A screen whose code did not arrive, with the way to load it again. */
export const DidNotArrive: Story = {};
