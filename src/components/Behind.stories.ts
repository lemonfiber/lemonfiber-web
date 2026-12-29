import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Behind from "./Behind.svelte";

const meta = {
  title: "Foundations/Behind",
  component: Behind,
} satisfies Meta<typeof Behind>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A step that did not come through, and a scheduled run a stop left going. */
export const AStepAndARun: Story = {
  args: {
    left: [
      {
        said: "The proxy's routes: the proxy did not answer",
        act: "Start the stack, which tries it again",
        commands: ["lemonfiber up"],
      },
      {
        said: "The outside watcher's monitors: it refused the key",
        act: "Give the watcher a key it takes",
        commands: [],
      },
      {
        said: "A scheduled run of recyclarr is still going.",
        act: "It ends by itself. This command ends it sooner.",
        commands: ["docker stop 3f2a9c0b1d4e"],
        runs: "stop",
      },
    ],
  },
};
