import type { Meta, StoryObj } from "@storybook/svelte-vite";
import LiveTV from "./LiveTV.svelte";
import { kitsChannels, ON_AIR } from "../api/channels";

const meta = {
  title: "Surfaces/LiveTV",
  component: LiveTV,
  args: {
    listed: kitsChannels.channels,
    guide: undefined,
    screen: undefined,
    now: ON_AIR,
    onwatch: () => undefined,
    onguide: () => undefined,
    onunguide: () => undefined,
    onstop: () => undefined,
    onretry: () => undefined,
    onclose: () => undefined,
  },
} satisfies Meta<typeof LiveTV>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The channels listed for the member, with nothing open. */
export const Listed: Story = {};

/** No channel listed: nothing is drawn. */
export const NoneListed: Story = { args: { listed: [] } };
