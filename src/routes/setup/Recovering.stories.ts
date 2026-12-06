import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Recovering from "./Recovering.svelte";
import { interrupted } from "../../api/setups";

const meta = {
  title: "Surfaces/Recovering",
  component: Recovering,
  args: { wizard: interrupted, busy: false, onmove: () => undefined },
} satisfies Meta<typeof Recovering>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Setup whose apply stopped part-way, opened on the way out of it: what it
 * had written, and the ways on from there.
 */
export const AnApplyThatStopped: Story = {};

/** The same, while a way on is being taken and cannot be asked for twice. */
export const TakingAWayOn: Story = { args: { busy: true } };
