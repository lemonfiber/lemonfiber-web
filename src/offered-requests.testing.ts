/**
 * Every request another surface can make of the stack, each placed in one of
 * three lists: offered here, offered elsewhere by rule, or not offered yet.
 */
import { ACTIONS, isActionName, type ActionName } from "@lemonfiber/sdk-ts";
import { everyConfiguring } from "./lib/configuring";
import { everyFinding } from "./lib/finding";
import { everyHosting } from "./lib/hosting";
import { everyMending } from "./lib/mending";
import { everyPairing } from "./lib/pairing";
import { everyReclaiming } from "./lib/reclaiming";
import { everyCleaning } from "./lib/cleaning";
import { everyFilling } from "./lib/filling";
import { everyMoving } from "./lib/moving";
import { everyPlugging } from "./lib/plugging";
import { everyKeying } from "./routes/keying.svelte";
import { everyRemoving } from "./lib/removing";
import { everyRevoking } from "./lib/revoking";
import { everyScheduling } from "./lib/scheduling";
import { everySubtitling } from "./lib/subtitling";
import { everyValuing } from "./lib/valuing";
import { everyEntering } from "./lib/entering";
import { everySeeding } from "./lib/seeding";
import { everySharing } from "./lib/sharing";
import { everyUpdating } from "./lib/updating";
import { everyTending } from "./lib/tending";
import { everyTuning } from "./lib/tuning";
import { everyUpkeep } from "./lib/upkeep";
import { everyDoing } from "./lib/work";
import { named, type Feature } from "./offered.testing";

/**
 * Every request another surface can make of the stack that is not an action:
 * the setup walk its own endpoints serve, serving this surface, which the
 * command line does, then minting, listing and revoking keys, minting one as a
 * claim and collecting it, then registering, challenging, listing and revoking
 * device keys and importing the authenticator metadata they are judged by, then
 * registering, listing and removing push endpoints, reading the key every wake
 * is signed with and reading what a wake was sent to say, which the core serves
 * at routes of their own.
 */
export const NOT_ACTIONS = [
  "setup",
  "ui",
  "key-mint",
  "key-list",
  "key-revoke",
  "key-claim",
  "key-collect",
  "device-key-register",
  "device-key-challenge",
  "device-key-list",
  "device-key-revoke",
  "device-key-metadata-import",
  "push-endpoint-register",
  "push-endpoint-list",
  "push-endpoint-remove",
  "push-key-read",
  "wake-read",
] as const;

/** One request another surface can make. */
export type Request = ActionName | (typeof NOT_ACTIONS)[number];

/**
 * Every request another surface can make of the stack: every action the
 * contract lists, as the client exports them, then the rest.
 */
export const EVERY_REQUEST: readonly Request[] = [
  ...Object.keys(ACTIONS).filter((name) => isActionName(name)),
  ...NOT_ACTIONS,
];

/**
 * The lists of requests a screen walks, and the screen that walks each.
 *
 * A request is offered by being on one of these, drawn as a control on the
 * screen named. The list is imported rather than restated, so what is claimed
 * is what the screen is handed, and the screen either walks the list by name
 * or names each request in it.
 */
export const WALKED: readonly {
  readonly list: readonly Request[];
  readonly named: string;
  readonly by: readonly string[];
}[] = [
  {
    list: everyDoing,
    named: "everyDoing",
    by: ["src/routes/panels/Running.svelte"],
  },
  {
    list: everyMending,
    named: "everyMending",
    by: ["src/routes/panels/Mend.svelte"],
  },
  {
    list: everyUpkeep,
    named: "everyUpkeep",
    by: [
      "src/routes/panels/Backups.svelte",
      "src/routes/panels/Support.svelte",
    ],
  },
  {
    list: everyTuning,
    named: "everyTuning",
    by: ["src/routes/panels/Quality.svelte"],
  },
  {
    list: everyConfiguring,
    named: "everyConfiguring",
    by: ["src/routes/panels/Configuration.svelte"],
  },
  {
    list: everyTending,
    named: "everyTending",
    by: ["src/routes/panels/Tending.svelte", "src/routes/panels/Tended.svelte"],
  },
  {
    list: everyPairing,
    named: "everyPairing",
    by: ["src/routes/panels/Pairing.svelte"],
  },
  {
    list: everySharing,
    named: "everySharing",
    by: ["src/routes/panels/Line.svelte"],
  },
  {
    list: everyUpdating,
    named: "everyUpdating",
    by: ["src/routes/panels/Updates.svelte"],
  },
  {
    list: everyFinding,
    named: "everyFinding",
    by: ["src/routes/panels/Walk.svelte", "src/routes/panels/Trace.svelte"],
  },
  {
    list: everyHosting,
    named: "everyHosting",
    by: ["src/routes/panels/Hosting.svelte"],
  },
  {
    list: everyRemoving,
    named: "everyRemoving",
    by: ["src/routes/panels/Removal.svelte"],
  },
  {
    list: everySeeding,
    named: "everySeeding",
    by: ["src/routes/panels/Letting.svelte"],
  },
  {
    list: everyReclaiming,
    named: "everyReclaiming",
    by: ["src/routes/panels/Reclaim.svelte"],
  },
  {
    list: everyCleaning,
    named: "everyCleaning",
    by: ["src/routes/panels/Cleanup.svelte"],
  },
  {
    list: everyFilling,
    named: "everyFilling",
    by: ["src/routes/panels/Choosing.svelte"],
  },
  {
    list: everyMoving,
    named: "everyMoving",
    by: ["src/routes/panels/Moving.svelte"],
  },
  {
    list: everyKeying,
    named: "everyKeying",
    by: [
      "src/routes/panels/Keys.svelte",
      "src/routes/panels/Phones.svelte",
      "src/routes/panels/BrowserKey.svelte",
      "src/routes/panels/Woken.svelte",
    ],
  },
  {
    list: ["ask", "notify-choose", "play", "subtitle-flag", "tune", "watched"],
    named: "movedBy",
    by: ["src/api/member.ts"],
  },
  {
    list: ["push-key-read", "push-endpoint-register"],
    named: "wakingOf",
    by: ["src/api/waking.ts"],
  },
  {
    list: ["spoke"],
    named: "inUse",
    by: ["src/api/inuse.ts"],
  },
  {
    list: ["device-approve"],
    named: "approved",
    by: ["src/api/approving.ts"],
  },
  {
    list: ["setup"],
    named: "movedBy",
    by: ["src/routes/setting.svelte.ts", "src/routes/Setup.svelte"],
  },
  {
    list: everyPlugging,
    named: "everyPlugging",
    by: [
      "src/routes/panels/Plugins.svelte",
      "src/routes/panels/Plugging.svelte",
      "src/routes/panels/PlugOffer.svelte",
    ],
  },
  {
    list: everyRevoking,
    named: "everyRevoking",
    by: [
      "src/routes/panels/Credentials.svelte",
      "src/routes/panels/Granted.svelte",
      "src/routes/panels/Revoking.svelte",
    ],
  },
  {
    list: everyValuing,
    named: "everyValuing",
    by: [
      "src/routes/panels/Values.svelte",
      "src/routes/panels/Valued.svelte",
      "src/routes/panels/Valuing.svelte",
    ],
  },
  {
    list: everyEntering,
    named: "everyEntering",
    by: ["src/routes/panels/Entering.svelte"],
  },
  {
    list: everyScheduling,
    named: "everyScheduling",
    by: ["src/routes/panels/Scheduled.svelte"],
  },
  {
    list: everySubtitling,
    named: "everySubtitling",
    by: ["src/routes/panels/Subtitles.svelte"],
  },
];

/** Requests this console offers. */
export const OFFERED_REQUESTS: readonly Request[] = [
  "ask",
  "up",
  "down",
  "switch",
  "restart",
  "pull",
  "seed",
  "adopt",
  "repair",
  "diagnose",
  "accept",
  "undo",
  "reset",
  "backup",
  "restore",
  "support",
  "quality-set",
  "quality-reapply",
  "quality-upgrade",
  "quality-sync",
  "config-set",
  "invite",
  "reissue",
  "household-allow",
  "household-approve",
  "household-decline",
  "household-handoff",
  "remove",
  "companion-pair",
  "companion-certificate",
  "bandwidth",
  "downloads-pause",
  "downloads-resume",
  "update",
  "watch",
  "walkthrough",
  "search",
  "hosting-install",
  "hosting-remove",
  "forget",
  "uninstall",
  "stop-seeding",
  "space",
  "cleanup-plan",
  "cleanup-apply",
  "cleanup-prove",
  "wiring-fill",
  "migrate-adopt",
  "migrate-import",
  "migrate-beside",
  "migrate-replace",
  "key-list",
  "key-mint",
  "key-claim",
  "key-revoke",
  "device-key-list",
  "device-key-revoke",
  "device-key-register",
  "device-key-challenge",
  "device-key-metadata-import",
  "push-endpoint-list",
  "push-endpoint-remove",
  "push-key-read",
  "push-endpoint-register",
  "plugin-install",
  "plugin-update",
  "plugin-prove",
  "plugin-run",
  "plugin-remove",
  "credentials-revoke",
  "credentials-grant",
  "internal-certificate-replace",
  "settings-set",
  "settings-clear",
  "settings-secret",
  "setup",
  "run",
  "subtitles-fetch",
  "subtitles-prove",
  "notify-choose",
  "play",
  "spoke",
  "subtitle-flag",
  "tune",
  "watched",
  "device-approve",
];

/**
 * Requests this console does not offer because a requirement says it cannot,
 * each with that requirement and why.
 */
export const ELSEWHERE_REQUESTS: Partial<Record<Request, string>> = {
  ui: "G1-R1 — a surface cannot start itself; the address bar is the equivalent, since being able to ask is proof it is already serving",
  grant:
    "G1-R1 — a page never holds a token, so a member's paired client asks for its own grant; the equivalent is letting the device in by the code it shows (`device-approve`, G10-R22)",
  "key-collect":
    "C10-R20 — a key is collected by the program that will hold it, with the claim its link carries; the console mints the claim and shows its link",
};

/** Requests nobody has offered here yet, each with the feature it belongs to. */
export const NOT_YET_REQUESTS: Partial<Record<Request, Feature>> = {
  "push-woken": "ARCH-R404",
  "logs-export": "B4",
  "wake-read": "ARCH-R506",
  "cross-seed-search": "H1",
  "cross-seed-prove": "H1",
  "announce-reload": "H2",
  "announce-replay": "H2",
  "announce-prove": "H2",
  "playback-stats-backfill": "H8",
  "playback-stats-prove": "H8",
  "watched-hide": "H8",
  "metrics-regenerate": "K1",
  "metrics-prove": "K1",
};

/** Every request placed in a list. */
export const requests = named(
  OFFERED_REQUESTS,
  Object.keys(ELSEWHERE_REQUESTS),
  Object.keys(NOT_YET_REQUESTS),
);
