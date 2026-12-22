/**
 * What the credentials panel has asked for, as a screen is handed it: ending
 * a grant, and replacing the internal certificate.
 *
 * A screen is drawn from what it is handed, so a story and a test both hand it
 * this. The reports inside each record are the ones a suite stands in for a
 * running lemonfiber, in `../api/credentials`.
 */
import {
  komgaGrant,
  replacedCertificate,
  replaceOffer,
  revokedGrant,
  revokeOffer,
  wouldReplace,
  wouldGiveYours,
  wouldRevoke,
  yoursWaiting,
} from "../api/credentials";
import type { Revoker } from "../lib/revoking";
import type { Work } from "../lib/work";

/** A record of what ending the Komga grant would come to. */
export const revokeRead: Work = {
  id: "71",
  doing: "credentials-revoke",
  scoped: false,
  given: { plugin: komgaGrant.plugin, credential: komgaGrant.credential },
  at: "done",
  job: undefined,
  came: { kind: "credentials", report: wouldRevoke },
};

/** A record of that grant ended under its reading. */
export const revokeMade: Work = {
  ...revokeRead,
  id: "72",
  given: { ...revokeRead.given, offer: revokeOffer },
  came: { kind: "credentials", report: revokedGrant },
};

/** A record of what granting the operator's own Usenet password would come to. */
export const giveYoursRead: Work = {
  id: "73",
  doing: "credentials-grant",
  scoped: false,
  given: { plugin: yoursWaiting.plugin, credential: yoursWaiting.credential },
  at: "done",
  job: undefined,
  came: { kind: "credentials", report: wouldGiveYours },
};

/** A record of what replacing the internal certificate would come to. */
export const replaceRead: Work = {
  id: "81",
  doing: "internal-certificate-replace",
  scoped: false,
  given: {},
  at: "done",
  job: undefined,
  came: { kind: "credentials", report: wouldReplace },
};

/** A record of the internal certificate replaced under its reading. */
export const replaceMade: Work = {
  ...replaceRead,
  id: "82",
  given: { offer: replaceOffer },
  came: { kind: "credentials", report: replacedCertificate },
};

/** What pressing anything asks for, where nothing answers it. */
const nothing = (): void => undefined;

/** Nothing asked of any grant yet. */
export const revoker: Revoker = {
  work: [],
  asked: undefined,
  busy: false,
  onask: nothing,
  onleave: nothing,
  ondrop: nothing,
};
