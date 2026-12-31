import { coming } from "../api/inflights";
import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Dashboard from "./Dashboard.svelte";
import {
  controls,
  held,
  restartOffered,
  moment,
  stack,
  started,
  stillWaiting,
  unavailable,
} from "./fixture";
import { doorNumbered, frontDoor, house, unaskedHouse } from "./house";
import { leaking, unasked } from "./tunnel";
import { serverSilent } from "../api/obstacles";
import { playing } from "../api/playings";
import { news, requestsUnread } from "../api/tidings";
import { headsOfNews } from "../lib/news";
import { everyFlow } from "../lib/flow";

import {
  leftRunning,
  stoppedAgain,
  stoppedUnlisted,
  withheld,
} from "../api/marks";

const answered = { kind: "answered", secondsAgo: 4 } as const;
const never = { kind: "never" } as const;

const meta = {
  title: "Surfaces/Dashboard",
  component: Dashboard,
  argTypes: { flow: { control: "select", options: everyFlow } },
  args: {
    stack: { ok: true, value: stack },
    programs: { ok: true, value: stack },
    moment,
    flow: "live",
    read: answered,
    live: answered,
    controls,
  },
} satisfies Meta<typeof Dashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The connection is carrying, so the screen makes no claim about being
 * current: it simply is, and there is no banner.
 */
export const Live: Story = {};

/**
 * Nothing has answered yet. Every panel holds a place rather than showing an
 * empty figure, and the banner says the connection is still being opened —
 * which is not the same as one that failed.
 */
export const BeforeAnythingAnswers: Story = {
  args: {
    stack: undefined,
    programs: undefined,
    moment: undefined,
    flow: "opening",
    read: never,
    live: never,
    controls: { ...controls, forms: undefined },
  },
};

/**
 * The readings answered and the connection has not opened. The screen draws
 * what is running from the readings and says plainly that nothing has graded
 * it, rather than waiting for both.
 */
export const OnlyTheReadingsAnswered: Story = {
  args: { moment: undefined, flow: "opening", live: never },
};

/**
 * The connection carried figures and stopped. Everything stays on the screen
 * and the banner says what it now is: the last thing confirmed, not what is
 * true now.
 */
export const TheConnectionDropped: Story = {
  args: { flow: "stale", live: { kind: "silent", secondsAgo: 96 } },
};

/**
 * The connection broke and came back, and the stack said the alerts it sent
 * again are not all of those raised meanwhile: a quiet note above the alerts.
 */
export const AlertsMayBeMissing: Story = {
  args: { missing: true },
};

/**
 * Nothing answered at all, and nothing is opening the connection again: a first
 * opening is tried once. The banner interrupts, carries the one control that
 * asks for the connection again, and each panel says in the source's own words
 * why it is empty rather than showing a zero.
 */
export const NothingAnswered: Story = {
  args: {
    stack: {
      ok: false,
      problem: {
        kind: "unreachable",
        message: "lemonfiber is not answering. It may have been stopped.",
      },
    },
    programs: {
      ok: false,
      problem: {
        kind: "unreachable",
        message: "lemonfiber is not answering. It may have been stopped.",
      },
    },
    moment: undefined,
    flow: "lost",
    read: { kind: "silent", secondsAgo: 240 },
    live: never,
    onretry: () => undefined,
  },
};

/**
 * The tunnel is up, connected where the operator chose, and the download
 * program's own traffic is not going through it. Every other line on the panel
 * reads fine, which is exactly why the comparison is the one that carries the
 * mark: a tunnel carrying nothing is invisible without it.
 */
export const TheDownloadingIsNotInTheTunnel: Story = {
  args: { moment: { ...moment, vpn: { panel: "ready", data: leaking } } },
};

/**
 * A provider that forwards no port. An ordinary place to be rather than a
 * fault, so the panel says what it costs — fewer people able to reach you to
 * share with — instead of marking an absence red.
 */
export const NoPortIsForwarded: Story = {
  args: {
    moment: {
      ...moment,
      vpn: {
        panel: "ready",
        data: { ...leaking, egress_matches: true, forwarded_port: null },
      },
    },
  },
};

/**
 * The egress guard could not be asked whether its tunnel is up, so the match
 * was made without its answer and the panel says why beneath it.
 */
export const TheTunnelCouldNotBeAsked: Story = {
  args: { moment: { ...moment, vpn: { panel: "ready", data: unasked } } },
};

/**
 * No tunnel is configured, and the panel is left out altogether rather than
 * drawn permanently red for a choice somebody made on purpose.
 */
export const NoTunnelIsConfigured: Story = {
  args: { moment: { ...moment, vpn: null } },
};

/**
 * lemonfiber can no longer reach what it reads the figures off, while this
 * page's own connection to lemonfiber is carrying normally. Two connections,
 * and the one that failed is the one nothing on the screen would otherwise say
 * anything about.
 */
export const LemonfiberCannotReachTheEngine: Story = {
  args: { moment: { ...moment, telemetry: "disconnected" } },
};

/**
 * Six panels whose sources could not fill them. Each says so inside its own
 * border, in the words its source used, and the panels beside them carry on —
 * which is the whole of degrading honestly.
 */
export const PanelsThatCouldNotBeFilled: Story = {
  args: {
    moment: {
      ...moment,
      storage: unavailable,
      transfers: unavailable,
      queue: unavailable,
      door: unavailable,
      household: unavailable,
      vpn: unavailable,
    },
  },
};

/**
 * A stack with nothing wrong. Nothing stuck, nothing downloading, nothing
 * queued, nothing the operator has been told — said in words, because a row of
 * zeroes reads as a measurement and these are absences. The grading expands to
 * nothing either: a heading over a list that is not there would promise one.
 */
export const NothingWrong: Story = {
  args: {
    moment: {
      ...moment,
      alerts: [],
      health: {
        affected: [],
        standing: "healthy",
        wanting_attention: 0,
        worst: null,
      },
      stuck: [],
      transfers: { panel: "ready", data: [] },
      queue: { panel: "ready", data: [] },
    },
  },
};

/** More services with something waiting than fit beside each other. */
export const MoreWaitingThanFits: Story = {
  args: {
    moment: {
      ...moment,
      queue: {
        panel: "ready",
        data: [
          "bazarr",
          "bindery",
          "lidarr",
          "prowlarr",
          "radarr",
          "sabnzbd",
          "sonarr",
          "unpackerr",
        ].map((service, depth) => ({ service, depth, stuck: 0 })),
      },
    },
  },
};

/**
 * The one costly control has been pressed and nothing has happened yet. The
 * question stands under the controls rather than in place of them, so a reader
 * whose focus is still on the button they pressed reaches the answer by moving
 * forward. Every control is silenced without leaving the page.
 */
export const AskingBeforeItStops: Story = {
  args: { controls: { ...controls, confirming: "down" } },
};

/**
 * The stream carrying what the wait is still waiting for. It is its own row:
 * one wait speaks at a time and never names the work it belongs to, so filing
 * it under a job would be a claim the stream did not make.
 */
export const WhatTheWaitIsSaying: Story = {
  args: {
    controls: { ...controls, work: [started], waiting: stillWaiting },
  },
};

/**
 * Two services held back until the operator gives what they need: a VPN guard
 * waiting for its type and its key, and the torrent client that runs through
 * it. Each is named with everything it waits for and never a value, then how a
 * setting is given.
 */
export const ServicesHeldBack: Story = {
  args: {
    programs: { ok: true, value: { ...stack, waiting: held } },
  },
};

/**
 * Services a proof they owed did not hold for, as the operator reads them:
 * the one left running first, tagged in its row with why it could not be
 * stopped, then those stopped again, one with no row left, each proof with
 * what it came to.
 */
export const ServicesAProofDidNotHoldFor: Story = {
  args: {
    programs: {
      ok: true,
      value: { ...stack, marked: [leftRunning, stoppedAgain, stoppedUnlisted] },
    },
  },
};

/**
 * The same marks read with a key rather than as the operator: how each
 * stands, and that the proofs and the reason are not shown here.
 */
export const MarksWithheldFromAKey: Story = {
  args: {
    programs: {
      ok: true,
      value: {
        ...stack,
        marked: [leftRunning, stoppedAgain].map((mark) => withheld(mark)),
      },
    },
  },
};

/** A restart read first: every program it would restart, beside the yes. */
export const RestartReadFirst: Story = {
  args: { controls: { ...controls, work: [restartOffered] } },
};

/** A stop over two downloads still coming down: each named, with letting them finish beside the yes. */
export const StopOverDownloads: Story = {
  args: {
    controls: { ...controls, confirming: "down", inflight: () => coming },
  },
};

/** A restart read first over downloads it would interrupt, with no finishing offered. */
export const RestartOverDownloads: Story = {
  args: {
    controls: { ...controls, work: [restartOffered], inflight: () => coming },
  },
};

/**
 * A request in flight. No control can be pressed a second time, and none of
 * them leaves the page while it cannot be.
 */
export const AskingNow: Story = {
  args: { controls: { ...controls, busy: true } },
};

/**
 * The operator named a front door and this stack will not send anybody there.
 * The worked-out door stands, and the sentence under it carries what they
 * wrote and why it is not it — so an operator whose setting was refused finds
 * their own words rather than a door they did not choose.
 */
export const TheDoorTheOperatorNamedWasRefused: Story = {
  args: {
    moment: {
      ...moment,
      door: {
        panel: "ready",
        data: {
          ...frontDoor,
          chosen: {
            chosen: "refused",
            door: {
              named: "qbittorrent",
              because:
                "Nobody in the house should learn the download client exists.",
            },
          },
        },
      },
    },
  },
};

/**
 * The door is answering and nothing on this machine can say where another
 * device would reach it. A different thing to fix from a service that is down,
 * and told apart from it — one is fixed by starting something, the other by
 * giving this machine an address the household's devices can use.
 */
export const TheDoorHasNowhereToBeReachedAt: Story = {
  args: {
    moment: {
      ...moment,
      door: {
        panel: "ready",
        data: {
          ...frontDoor,
          standing: "stranded",
          address: null,
          unaddressed:
            "This machine will say neither what it is called nor where it is.",
          meaning:
            "The request surface is answering here, and nothing on this machine can say what address another device would reach it at.",
        },
      },
    },
  },
};

/** A door whose address does not answer from where the operator is asking. */
export const TheDoorDoesNotAnswerFromHere: Story = {
  args: {
    moment: {
      ...moment,
      door: {
        panel: "ready",
        data: { ...frontDoor, reaches: "not-here" },
      },
    },
  },
};

/**
 * Nothing at all is published to the household: an operator-only stack. Said
 * as that rather than by pointing at something absent, and the address that
 * would have been handed out is not substituted for.
 */
export const NoFrontDoorAtAll: Story = {
  args: {
    moment: {
      ...moment,
      door: {
        panel: "ready",
        data: {
          standing: "none",
          chosen: { chosen: "derived" },
          service: null,
          facing: null,
          address: null,
          reaches: "unknown",
          meaning:
            "This stack publishes nothing anybody in the house could begin at.",
          beside: [],
        },
      },
    },
  },
};

/**
 * A machine with no friendly name to publish. The address is a number, so what
 * is worth knowing about it sits under it as a caption: a number can change on
 * its own, and a bookmark that stops working is a question for the operator.
 */
export const AnAddressThatMayChange: Story = {
  args: {
    moment: {
      ...moment,
      door: {
        panel: "ready",
        data: {
          ...frontDoor,
          address: {
            url: doorNumbered,
            caution:
              "This is a number rather than a name, and the house's router may hand out a different one.",
          },
        },
      },
    },
  },
};

/**
 * Nothing in the house is waiting on the operator. Said in words, because an
 * empty table reads as a table nobody filled in.
 */
export const NothingIsWaitingOnTheOperator: Story = {
  args: {
    moment: {
      ...moment,
      household: {
        panel: "ready",
        data: {
          ...house,
          members: house.members.map((one) => ({ ...one, requests: [] })),
        },
      },
    },
  },
};

/**
 * The record could not be read at all. The same empty list as a house nobody
 * lives in, and the opposite fact — which is why the answer carries which of
 * the two it is, and why the panel says it.
 */
export const TheHouseCouldNotBeRead: Story = {
  args: {
    moment: {
      ...moment,
      household: {
        panel: "ready",
        data: {
          ...house,
          available: false,
          members: [],
          findings: [serverSilent],
        },
      },
    },
  },
};

/**
 * The media server listed everybody and the request service was not asked, so
 * nobody's requests were read. The panel says it could not be read rather than
 * that nothing is waiting — the two arrive as the same empty list, and an
 * operator told the second would go to bed on somebody's unruled request.
 */
export const NobodysRequestsWereRead: Story = {
  args: {
    moment: {
      ...moment,
      household: { panel: "ready", data: unaskedHouse },
    },
  },
};

/**
 * What the media server is playing now: a film in the living room, and an
 * episode paused on a phone.
 */
export const WhatIsPlaying: Story = {
  args: { playing: { ok: true, value: playing } },
};

/**
 * What is new since this browser last looked: a problem, one request and one
 * release arrived ahead of the ones seen, and each is listed under its kind
 * with a way to take them all as seen.
 */
export const WhatIsNew: Story = {
  args: {
    news: {
      told: { ok: true, value: news },
      noticed: { problems: [], requests: ["movies-7"], updates: ["0.19.0"] },
      onseen: () => undefined,
    },
  },
};

/**
 * Nothing is new, and the request service could not be read. The panel says
 * so, rather than letting an empty list read as nothing new.
 */
export const NothingNewAndRequestsUnread: Story = {
  args: {
    news: {
      told: { ok: true, value: requestsUnread },
      noticed: headsOfNews(news),
      onseen: () => undefined,
    },
  },
};
