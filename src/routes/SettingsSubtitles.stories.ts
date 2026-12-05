import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Settings from "./Settings.svelte";
import { inForce } from "../api/qualities";
import { degraded, fetchedAll, unfound } from "../api/subtitles";
import type { Subtitles } from "../lib/subtitled";
import type { Subtitler } from "../lib/subtitling";
import type { Work } from "../lib/work";

const answered = { kind: "answered", secondsAgo: 6 } as const;

const nothing = (): void => undefined;

/** One record of fetching every missing subtitle, answered with what it came to. */
const record = (id: string, report: Subtitles): Work => ({
  id,
  doing: "subtitles-fetch",
  scoped: false,
  given: {},
  at: "done",
  job: "6162636465666768",
  came: { kind: "subtitles", report },
});

/** What fetching subtitles and proving their wiring asks for, with these records under it. */
const subtitler = (work: readonly Work[]): Subtitler => ({
  work,
  asked: undefined,
  busy: false,
  onask: nothing,
  onleave: nothing,
  ondrop: nothing,
});

/**
 * The settings screen with where finding subtitles stands, which can be
 * fetched now or have its wiring proved. The rest of the screen stands as it
 * does live.
 */
const meta = {
  title: "Surfaces/Settings/Subtitles",
  component: Settings,
  args: {
    quality: { ok: true, value: inForce },
    subtitles: { ok: true, value: degraded },
    freshness: answered,
    subtitler: subtitler([]),
  },
} satisfies Meta<typeof Settings>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A provider turned away and one held back: each provider with where it
 * stands, and each title missing a language, a whole title offered alone.
 */
export const HeldBack: Story = {};

/** What fetching every missing subtitle came to, under the controls. */
export const Fetched: Story = {
  args: { subtitler: subtitler([record("1", fetchedAll)]) },
};

/** A stack with no subtitle finder, which offers nothing and misses nothing. */
export const NoFinder: Story = {
  args: { subtitles: { ok: true, value: unfound } },
};

/** The reading did not answer, and says so in lemonfiber's words. */
export const NothingAnswered: Story = {
  args: {
    subtitles: {
      ok: false,
      problem: {
        kind: "unreachable",
        message: "lemonfiber is not answering. It may have been stopped.",
      },
    },
  },
};
