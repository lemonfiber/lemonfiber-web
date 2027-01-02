/**
 * What the plugins panel has asked for, as a screen is handed it.
 *
 * A screen is drawn from what it is handed, so a story and a test both hand it
 * this. The reports inside each record are the ones a suite stands in for a
 * running lemonfiber, in `../api/plugs`.
 */
import { quietStack } from "../api/inflights";
import {
  endedCarried,
  installOffer,
  madeInstall,
  readInstall,
  wouldInstallGranting,
  wouldInstallGuarded,
  wouldRemove,
  wouldInstallWaiting,
  wouldInstallYours,
  wouldInstall,
  wouldUpdate,
  wouldUpdateData,
} from "../api/plugs";
import { readProve, readRun } from "../api/proofs";
import type { Plugger } from "../lib/plugging";
import type { Work } from "../lib/work";

export { installOffer, readInstall } from "../api/plugs";

/** A record of what installing the subtitle fetcher would come to. */
export const installRead: Work = {
  id: "61",
  doing: "plugin-install",
  scoped: false,
  given: { source: "subtitle-fetch" },
  at: "done",
  job: undefined,
  came: { kind: "plugins", report: readInstall },
};

/** A record of reading an install one of whose services takes a privileged shape. */
export const installReadGuarded: Work = {
  ...installRead,
  id: "60",
  came: {
    kind: "plugins",
    report: { ...readInstall, install: wouldInstallGuarded },
  },
};

/** A record of reading an install a credential of another service would cross to. */
export const installReadGranting: Work = {
  ...installRead,
  id: "59",
  came: {
    kind: "plugins",
    report: { ...readInstall, install: wouldInstallGranting },
  },
};

/**
 * A record of reading an install the operator's own credentials would cross
 * to, beside another service's.
 */
export const installReadYours: Work = {
  ...installRead,
  id: "55",
  came: {
    kind: "plugins",
    report: { ...readInstall, install: wouldInstallYours },
  },
};

/** A record of reading an install that would end a grant the plugin was handed. */
export const installReadEnding: Work = {
  ...installRead,
  id: "56",
  came: {
    kind: "plugins",
    report: {
      ...readInstall,
      install: { ...wouldInstall, ended: [endedCarried] },
    },
  },
};

/** A record of reading an install that would leave its service held back. */
export const installReadWaiting: Work = {
  ...installRead,
  id: "58",
  came: {
    kind: "plugins",
    report: { ...readInstall, install: wouldInstallWaiting },
  },
};

/** A record of that install, made under its reading. */
export const installMade: Work = {
  ...installRead,
  id: "62",
  given: { source: "subtitle-fetch", offer: installOffer },
  came: { kind: "plugins", report: madeInstall },
};

/** A record of what updating the fetcher would come to. */
export const updateRead: Work = {
  id: "63",
  doing: "plugin-update",
  scoped: false,
  given: { plugin: "subtitle-fetch", source: "example.org/subtitle-fetch.git" },
  at: "done",
  job: undefined,
  came: {
    kind: "plugins",
    report: {
      ...readInstall,
      agreement: "plugin-update:5d20",
      install: null,
      update: wouldUpdateData,
    },
  },
};

/**
 * A record of reading an update of the fetcher, whose new version asks for the
 * series manager's key the installed one already holds.
 */
export const updateReadGranting: Work = {
  ...updateRead,
  id: "65",
  came: {
    kind: "plugins",
    report: {
      ...readInstall,
      agreement: "plugin-update:6a31",
      install: null,
      update: { ...wouldUpdate, install: wouldInstallGranting },
    },
  },
};

/** A record of reading that update again, under a reading of its own. */
export const updateReadGrantingAgain: Work = {
  ...updateReadGranting,
  id: "66",
  came: {
    kind: "plugins",
    report: {
      ...readInstall,
      agreement: "plugin-update:6a32",
      install: null,
      update: { ...wouldUpdate, install: wouldInstallGranting },
    },
  },
};

/** A record of what removing the fetcher would come to. */
export const removeRead: Work = {
  ...updateRead,
  id: "64",
  doing: "plugin-remove",
  given: { plugin: "subtitle-fetch" },
  came: {
    kind: "plugins",
    report: {
      ...readInstall,
      agreement: "plugin-remove:7e01",
      install: null,
      removal: wouldRemove,
    },
  },
};

/** A record of what proving the fetcher again would ask. */
export const proveRead: Work = {
  ...updateRead,
  id: "67",
  doing: "plugin-prove",
  given: { plugin: "subtitle-fetch" },
  came: { kind: "plugins", report: readProve },
};

/** A record of what running the fetcher's refresh recipe would call and carry. */
export const runRead: Work = {
  ...updateRead,
  id: "68",
  doing: "plugin-run",
  given: { plugin: "subtitle-fetch", recipe: "refresh" },
  came: { kind: "plugins", report: readRun },
};

/** What pressing anything asks for, where nothing answers it. */
const nothing = (): void => undefined;

/** Nothing asked of any plugin yet. */
export const plugger: Plugger = {
  work: [],
  asked: undefined,
  busy: false,
  inflight: quietStack,
  onask: nothing,
  onleave: nothing,
  ondrop: nothing,
};
