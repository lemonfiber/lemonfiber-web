import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Written from "./Written.svelte";

/** A request the story never sees answered: nothing here is pressed. */
const unanswered = () => new Promise<never>(() => undefined);

const meta = {
  title: "Surfaces/Written",
  component: Written,
  args: {
    background: [],
    reaching: {
      at: "",
      token: "",
      sending: unanswered,
      fetching: unanswered,
    },
    onrefused: () => undefined,
    pausing: () => Promise.resolve(),
    onopen: () => undefined,
  },
} satisfies Meta<typeof Written>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Setup written, with the stack configured and neither running nor wired:
 * starting it, connecting it once it runs, and the console one press away.
 */
export const SetupWritten: Story = {};
