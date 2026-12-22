/**
 * A secret entered for a service held back waiting for it, as a suite stands
 * lemonfiber's answer in: the secret and whose it is, never its value.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { values } from "./values";

/** Every setting and secret, and a secret entered among them. */
type Values = ByKind["settings"]["data"];

/** The secret the guard waits for, by its name. */
export const tunnelKeyName = "gluetun:wireguard-key";

/** The guard's key entered, which started the guard it held back. */
export const enteredKey: Values = {
  ...values,
  waiting: [],
  entered: {
    secret: tunnelKeyName,
    whose: { of: "namespace", namespace: "gluetun" },
    held: true,
    restarts: ["qbittorrent"],
    starts: ["gluetun"],
    proved: [],
    stopped: [],
    unstopped: [],
  },
};

/** The guard's key entered on a stack that is stopped, so nothing started. */
export const enteredStopped: Values = {
  ...enteredKey,
  entered: {
    secret: tunnelKeyName,
    whose: { of: "namespace", namespace: "gluetun" },
    held: true,
    restarts: [],
    starts: [],
    proved: [],
    stopped: [],
    unstopped: [],
    unrestarted: "the stack is not running",
  },
};
