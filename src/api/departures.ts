/**
 * What taking somebody out of the household is answered with, as a suite
 * stands it in for a running lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { Departure } from "../lib/departed";

/** The name the reading of Kit's removal goes by. */
export const departureOffer = "removal:7e21";

/** What taking Kit out would cost, with nobody removed. */
export const wouldRemove: Departure = {
  "asks-through-the-request-service": true,
  confirmed: false,
  findings: [],
  name: "Kit",
  offer: departureOffer,
  rehearsed: false,
  requests: 3,
  revoked: "nothing",
  "taken-out": "deleted",
  "watch-history":
    "Their watch history goes with the account, and cannot be got back.",
};

/** Kit taken out under that reading, from both services. */
export const removedKit: Departure = {
  ...wouldRemove,
  confirmed: true,
  revoked: "everywhere",
  "watch-history":
    "Their watch history went with the account, and cannot be got back.",
};
