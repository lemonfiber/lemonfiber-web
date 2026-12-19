import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Drawn from "./Drawn.svelte";
import { drawnStack } from "../api/health";

const answered = { kind: "answered", secondsAgo: 6 } as const;

const meta = {
  title: "Surfaces/Drawn",
  component: Drawn,
  args: {
    named: "stack",
    dashboard: { ok: true, value: drawnStack },
    keep: 30,
    freshness: answered,
  },
} satisfies Meta<typeof Drawn>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The stack dashboard over an hour: a chart of two lines with a table saying
 * the same, a panel of one point, one that drew nothing and one whose query
 * was refused.
 */
export const OverAnHour: Story = {};

/** A store keeping a single day offers no range further back. */
export const KeptForADay: Story = { args: { keep: 1 } };

/** Before the dashboard answers, it is named by its address. */
export const NotYetAnswered: Story = {
  args: { dashboard: undefined, freshness: { kind: "never" } },
};

/** A dashboard the stack does not make, refused. */
export const Refused: Story = {
  args: {
    named: "gone",
    dashboard: {
      ok: false,
      problem: { kind: "refused", message: "No dashboard is named gone." },
    },
  },
};
