import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Player from "./Player.svelte";

const meta = {
  title: "Surfaces/Player",
  component: Player,
  args: {
    screen: { at: "asking", id: "f01", name: "Arrival" },
    onstop: () => undefined,
    onretry: () => undefined,
    onclose: () => undefined,
  },
} satisfies Meta<typeof Player>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Asked to play, and waiting for where it plays from. Nothing buffers yet. */
export const Asking: Story = {};

/** It plays nowhere, and the member is told why, with a way to ask again. */
export const Declined: Story = {
  args: {
    screen: {
      at: "declined",
      id: "f01",
      name: "Arrival",
      said: "Your library isn't working right now, and whoever runs the house has been told.",
    },
  },
};
