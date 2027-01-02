/**
 * What the household panels have asked for, as a screen is handed it.
 *
 * A screen is drawn from what it is handed, so a story and a test both hand it
 * this. The reports inside each record are the ones a suite stands in for a
 * running lemonfiber, in `../api/invitations`, `../api/handoffs`,
 * `../api/departures` and `./house`.
 */
import {
  joinable,
  offered,
  unjoinable,
  withCode,
  wouldOffer,
  wouldReissue,
} from "../api/invitations";
import { connectedSam, readyForSam } from "../api/handoffs";
import { removedKit, wouldRemove } from "../api/departures";
import { household } from "./house";
import type { Tender } from "../lib/tending";
import type { Work } from "../lib/work";

export { claimAt, offered, reissued, wouldOffer } from "../api/invitations";
export { departureOffer, removedKit, wouldRemove } from "../api/departures";

/** A record of an offer read, with nothing made yet. */
export const readOffer: Work = {
  id: "51",
  doing: "invite",
  scoped: false,
  given: { name: "Sam", age_limit: 12, unrated: "block" },
  at: "done",
  job: undefined,
  came: { kind: "invitation", report: wouldOffer },
};

/** A record of the offer made, on the terms that were read. */
export const madeOffer: Work = {
  ...readOffer,
  id: "52",
  given: { ...readOffer.given, confirm: true },
  came: { kind: "invitation", report: offered },
};

/** A record of the offer made, with its links. */
export const joinableOffer: Work = {
  ...readOffer,
  id: "57",
  given: { ...readOffer.given, confirm: true },
  came: { kind: "invitation", report: joinable },
};

/** A record of the offer made with a one-time code beside its links. */
export const codedOffer: Work = {
  ...joinableOffer,
  id: "61",
  came: { kind: "invitation", report: withCode },
};

/** A record of the offer made where the app has no link to open. */
export const appLessOffer: Work = {
  ...joinableOffer,
  id: "62",
  came: { kind: "invitation", report: unjoinable },
};

/** A record of Kit's new way in after a lost device, read with nothing changed. */
export const readRenewal: Work = {
  ...readOffer,
  id: "60",
  doing: "reissue",
  given: { name: "Kit", lost: true },
  came: { kind: "invitation", report: wouldReissue },
};

/** A record of one request let through, and the household it left. */
export const letThrough: Work = {
  id: "53",
  doing: "household-approve",
  scoped: false,
  given: { request: "44" },
  at: "done",
  job: undefined,
  came: { kind: "household", report: household },
};

/** A record of a code issued for Kit's device, with the steps to sign in. */
export const handedKit: Work = {
  id: "54",
  doing: "household-handoff",
  scoped: false,
  given: { name: "Kit" },
  at: "done",
  job: undefined,
  came: {
    kind: "handoff",
    report: {
      ...readyForSam,
      name: "Kit",
      steps: [
        "Install the app on the device.",
        "Scan the code, or type the address.",
        "Sign in as Kit.",
      ],
    },
  },
};

/** A record of Kit's devices signed in, with nothing left to do. */
export const signedInKit: Work = {
  ...handedKit,
  id: "55",
  came: { kind: "handoff", report: { ...connectedSam, name: "Kit" } },
};

/** A record of reading what taking Kit out would cost, with nobody removed. */
export const readRemoval: Work = {
  id: "58",
  doing: "remove",
  scoped: false,
  given: { name: "Kit" },
  at: "done",
  job: undefined,
  came: { kind: "removal", report: wouldRemove },
};

/** A record of Kit taken out under that reading. */
export const madeRemoval: Work = {
  ...readRemoval,
  id: "59",
  given: { name: "Kit", offer: wouldRemove.offer },
  came: { kind: "removal", report: removedKit },
};

/** What pressing anything asks for, where nothing answers it. */
const nothing = (): void => undefined;

/** Nothing asked yet, and nothing pressed answered. */
export const tender: Tender = {
  work: [],
  asked: undefined,
  busy: false,
  onask: nothing,
  onleave: nothing,
  ondrop: nothing,
};
