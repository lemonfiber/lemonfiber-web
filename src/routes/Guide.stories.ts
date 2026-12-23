import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Guide from "./Guide.svelte";
import { kitsGuide, ON_AIR } from "../api/channels";
import { markedToMembers } from "../api/obstacles";

const meta = {
  title: "Surfaces/Guide",
  component: Guide,
  args: {
    guide: { at: "answered", value: kitsGuide },
    now: ON_AIR,
    onwatch: () => undefined,
    onclose: () => undefined,
  },
} satisfies Meta<typeof Guide>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each channel's programmes in the order they start, one left out as a gap. */
export const Answered: Story = {};

/** Asked for, and waiting for the house to answer. */
export const Waiting: Story = { args: { guide: "asking" } };

/** The house did not answer. */
export const NotRead: Story = {
  args: {
    guide: {
      at: "unanswered",
      problem: { kind: "unreachable", message: "The house is not answering." },
    },
  },
};

/** Live TV is not working right now, said above the guide in lemonfiber's words. */
export const NotWorkingRightNow: Story = {
  args: { stalled: markedToMembers },
};
