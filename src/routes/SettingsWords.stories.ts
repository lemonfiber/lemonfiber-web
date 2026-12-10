import { missing } from "@lemonfiber/sdk-ts";
import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Settings from "./Settings.svelte";
import { inForce } from "../api/qualities";
import { seed, vocabulary } from "../api/vocabularies";

const answered = { kind: "answered", secondsAgo: 6 } as const;

const nothing = (): void => undefined;

/**
 * The settings screen with the words lemonfiber explains, and one word asked
 * of it as it was met. The rest of the screen stands as it does live.
 */
const meta = {
  title: "Surfaces/Settings/Words",
  component: Settings,
  args: {
    quality: { ok: true, value: inForce },
    glossary: { ok: true, value: vocabulary },
    freshness: answered,
  },
} satisfies Meta<typeof Settings>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * One word asked of lemonfiber: its entry, found in whatever case and form it
 * was typed.
 */
export const OneWordAsked: Story = {
  args: {
    definer: {
      reading: { ok: true, value: seed },
      busy: false,
      onlook: nothing,
    },
  },
};

/** A word lemonfiber does not explain, answered in its own words. */
export const AWordNotExplained: Story = {
  args: {
    definer: {
      reading: { ok: false, problem: missing("frobnicate") },
      busy: false,
      onlook: nothing,
    },
  },
};
