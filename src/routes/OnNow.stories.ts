import type { Meta, StoryObj } from "@storybook/svelte-vite";
import OnNow from "./OnNow.svelte";
import { kitsChannels } from "../api/channels";
import { markedToMembers } from "../api/obstacles";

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

/** Live TV is not working right now, said above the channels in lemonfiber's words. */
export const NotWorkingRightNow: Story = {
  args: { stalled: markedToMembers },
};
