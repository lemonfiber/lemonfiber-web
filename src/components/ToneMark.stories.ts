import type { Meta, StoryObj } from "@storybook/svelte-vite";
import ToneMark from "./ToneMark.svelte";
import { everyTone, severityWord } from "../lib/state";

const meta = {
  title: "Foundations/ToneMark",
  component: ToneMark,
  argTypes: { tone: { control: "select", options: everyTone } },
  args: { tone: "calm" },
} satisfies Meta<typeof ToneMark>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A strand seen end-on: terminated, and claiming nothing more. */
export const Calm: Story = {};

/** A note: worth an eye, not an interruption. */
export const Watch: Story = { args: { tone: "watch" } };

/** A warning triangle: it wants you now. */
export const Alarm: Story = { args: { tone: "alarm" } };

/** Standing where no words beside it say the severity, so it says it itself. */
export const Named: Story = {
  args: { tone: "alarm", label: severityWord("alarm") },
};
