import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Raised from "./Raised.svelte";
import { cleared, raised } from "./fixture";

const meta = {
  title: "Surfaces/Raised",
  component: Raised,
  args: { told: raised, ondismiss: () => undefined },
} satisfies Meta<typeof Raised>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * An alarm the stream says just started, over whichever screen is open: what
 * happened, what it means, the likeliest thing to do, and a way to put it away.
 */
export const AnAlarmStarting: Story = {};

/** A condition the stream says is over, which waits for the reader to pause. */
export const AConditionEnding: Story = { args: { told: cleared } };
