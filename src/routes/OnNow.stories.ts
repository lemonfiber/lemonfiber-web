import type { Meta, StoryObj } from "@storybook/svelte-vite";
import OnNow from "./OnNow.svelte";
import { kitsChannels } from "../api/channels";

const meta = {
  title: "Surfaces/OnNow",
  component: OnNow,
  args: {
    channels: kitsChannels.channels,
    onwatch: () => undefined,
    onguide: () => undefined,
  },
} satisfies Meta<typeof OnNow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each channel with what is on it now, one with nothing listed, and the guide offered. */
export const Channels: Story = {};
