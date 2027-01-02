import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Checks from "./Checks.svelte";
import { allWell, attributed, diagnosis } from "./findings";
import { keeper, readBundle } from "./keeping";
import {
  mender,
  offered,
  putBack,
  resetMade,
  resetRead,
  undoRead,
} from "./mended";
import {
  automated,
  blind,
  gathered,
  healing,
  notBack,
  quiet,
  unautomated,
  unkept,
  watched,
} from "../api/health";
import { changed } from "../api/histories";
import { survey, unread } from "../api/surveys";
import { adoptOffer, mover } from "./movings";

const answered = { kind: "answered", secondsAgo: 6 } as const;
const never = { kind: "never" } as const;

const notAnswering = {
  ok: false,
  problem: {
    kind: "unreachable",
    message: "lemonfiber is not answering. It may have been stopped.",
  },
} as const;

const meta = {
  title: "Surfaces/Checks",
  component: Checks,
  args: {
    diagnosis: { ok: true, value: diagnosis },
    freshness: answered,
  },
} satisfies Meta<typeof Checks>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A run with every kind of verdict in it. The banner carries the run's own
 * grading; each row carries the check's own outcome, what it found, and — where
 * a service wrote something — its own words underneath.
 */
export const WhatTheChecksFound: Story = {};

/**
 * Everything that ran passed. The rows stay: a check that passed is evidence,
 * and a screen that showed only failures could not be read as a clean bill.
 */
export const EverythingPassed: Story = {
  args: { diagnosis: { ok: true, value: allWell } },
};

/**
 * A run in which something could not be established. The grading is calm and it
 * is not a pass, which is the distinction the whole subsystem exists for.
 */
export const HealthCouldNotBeEstablished: Story = {
  args: {
    diagnosis: {
      ok: true,
      value: {
        rehearsed: false,
        overall: "unknown",
        findings: diagnosis.findings.slice(4, 6),
      },
    },
  },
};

/**
 * Checks from everywhere a check can come from. The stack's own row is left
 * unmarked; every other row says under its title where it came from — a named
 * plugin, the operator, or that nobody could say, with the stack's reason — and
 * one line under the rows says what an unmarked row is.
 */
export const WhereEachCheckCameFrom: Story = {
  args: { diagnosis: { ok: true, value: attributed } },
};

/**
 * Nothing has answered yet. The panel holds a place rather than showing an
 * empty run, and there is no banner: an empty grading would be a claim about a
 * run that has not happened.
 */
export const BeforeAnythingAnswers: Story = {
  args: { diagnosis: undefined, freshness: never },
};

/**
 * A run that produced no finding at all. Said in words, because a panel with
 * nothing in it reads as a screen that failed rather than as a run with nothing
 * to report.
 */
export const NothingWasChecked: Story = {
  args: {
    diagnosis: {
      ok: true,
      value: { rehearsed: false, overall: "unknown", findings: [] },
    },
  },
};

/**
 * The reading did not answer. The panel says so in the words the client used,
 * rather than showing a run that never happened as a run that found nothing.
 */
export const NothingAnswered: Story = {
  args: {
    diagnosis: notAnswering,
    freshness: { kind: "silent", secondsAgo: 240 },
  },
};

/**
 * What can be put right, read before anything is agreed to: what each repair
 * would do, what else it changes, and whether it can be put back. One is
 * chosen, and the yes names the offer it was read in.
 */
export const WhatCanBePutRight: Story = {
  args: {
    mender: { ...mender, work: [offered], picked: ["services.health"] },
  },
};

/**
 * The checks that take the tunnel away, asked about before they run. The
 * other controls are silenced while the question stands.
 */
export const AskedBeforeItDisturbs: Story = {
  args: { mender: { ...mender, asked: { doing: "diagnose" } } },
};

/** What putting the last repair back would delete, read before a yes for those files alone. */
export const AnUndoThatDeletesFiles: Story = {
  args: { mender: { ...mender, work: [undoRead] } },
};

/**
 * Putting the last repair back, and what it came to: what went back, and what
 * could not, in the words given.
 */
export const WhatPuttingBackCameTo: Story = {
  args: { mender: { ...mender, work: [putBack] } },
};

/**
 * A full reset read before anything is reverted: every edit and connection
 * that would go back to lemonfiber's own state, the plugins that would or
 * could not take a guarded service's place, and the yes naming that reading.
 */
export const WhatAResetWouldRevert: Story = {
  args: { mender: { ...mender, work: [resetRead] } },
};

/** Everything reverted under that reading, and what went. */
export const WhatAResetReverted: Story = {
  args: { mender: { ...mender, work: [resetMade, resetRead] } },
};

/**
 * What a support bundle would hold, read before it is written: every file in
 * full, where it would go and how large it would be, and what could not be
 * gathered.
 */
export const WhatABundleWouldHold: Story = {
  args: { keeper: { ...keeper, work: [readBundle] } },
};

/**
 * Everything lemonfiber changed, newest first: a setting that can be put back
 * whole, and a fix made with two others, stamped while the clock would not
 * answer, that goes back only in part.
 */
export const WhatLemonfiberChanged: Story = {
  args: { history: { ok: true, value: changed } },
};

/**
 * What is already on this machine: a project with a Sonarr lemonfiber could
 * take over and a helper it could not, the port they both want, two services
 * taken over at different versions, a layout that cannot hold a hardlink,
 * what may be done, and what is named and not carried.
 */
export const AlreadyOnThisMachine: Story = {
  args: { survey: { ok: true, value: survey } },
};

/** A survey that could not ask the container engine. */
export const TheEngineDidNotAnswer: Story = {
  args: { survey: { ok: true, value: unread } },
};

/**
 * Acting on what is already here: each way forward offered, and what adopting
 * would come to, its yes standing under it.
 */
export const MovingIn: Story = {
  args: {
    survey: { ok: true, value: survey },
    mover: { ...mover, work: [adoptOffer] },
  },
};

/**
 * The machine's health: a start with no check after it and a stack that has
 * not come back, what watches it from outside with a heartbeat nothing checks
 * in with, stuck downloads healed by strikes, each followed to its trace, and
 * the automations the stack runs, one proved and one never run, and the
 * metrics pipeline with a service answering, one not and one unmonitored.
 */
export const HowTheMachineStands: Story = {
  args: {
    boot: { ok: true, value: notBack },
    watcher: { ok: true, value: watched },
    healing: { ok: true, value: healing },
    automations: { ok: true, value: automated },
    metrics: { ok: true, value: gathered },
    onfollow: () => undefined,
  },
};

/**
 * A watcher that does not answer, which is no all-clear, healing that only
 * looks, with nothing unhealthy, a stack running no automation, and a metrics
 * store that cannot be written, which keeps nothing.
 */
export const NothingSeenFromOutside: Story = {
  args: {
    watcher: { ok: true, value: blind },
    healing: { ok: true, value: quiet },
    automations: { ok: true, value: unautomated },
    metrics: { ok: true, value: unkept },
  },
};
