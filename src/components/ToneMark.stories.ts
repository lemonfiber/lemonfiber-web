import type { Meta, StoryObj } from "@storybook/svelte-vite";
import ToneMark from "./ToneMark.svelte";
import { everyTone, severityWord } from "../lib/state";

const meta = {
  title: "Foundations/ToneMark",
  component: ToneMark,
  argTypes: { tone: { control: "select", options: everyTone } },
} satisfies Meta<typeof ToneMark>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A strand seen end-on: terminated, and claiming nothing more. */
export const NothingNeeded: Story = {
  args: { tone: "calm", label: severityWord("calm") },
};

/** A note: worth an eye, not an interruption. */
export const WorthWatching: Story = {
  args: { tone: "watch", label: severityWord("watch") },
};

/** A warning triangle: it wants you now. */
export const NeedsYou: Story = {
  args: { tone: "alarm", label: severityWord("alarm") },
};

/**
 * Beside words that already say the same thing. The mark carries no name of
 * its own, so a screen reader hears it once.
 */
export const BesideItsOwnWords: Story = { args: { tone: "alarm" } };
