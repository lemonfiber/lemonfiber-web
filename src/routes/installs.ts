/**
 * Parts of this build a start offers to install, as the console is handed
 * them.
 */
import type { Lifecycle } from "../lib/came";
import type { PluginTaking } from "../lib/plugged";
import type { Work } from "../lib/work";
import { job, ran } from "./fixture";

/** A media server's service taking the host's render devices. */
export const rendering: PluginTaking = {
  service: "plex",
  shape: "render",
  grants: [],
  devices: ["/dev/dri"],
  grouped: true,
  approval: "render@plex",
};

/**
 * What a start that wrote and started nothing for want of a yes to the install
 * it offers from this build came back with, the install's service taking the
 * render shape.
 */
export const unansweredReport: Lifecycle = {
  ...ran,
  command: [],
  services: [],
  offer: "up:plex",
  installing: [
    {
      plugin: "plex",
      offer: "install:plex",
      taking: [rendering],
      approvals: ["render@plex"],
    },
  ],
};

/** The record of a start of the whole stack that came back with `report`. */
export function startCame(report: Lifecycle): Work {
  return {
    id: "12",
    doing: "up",
    scoped: false,
    given: { forms: [] },
    at: "done",
    job,
    came: { kind: "lifecycle", report },
  };
}

/** The record of the start that came back unanswered. */
export const startUnanswered = startCame(unansweredReport);
