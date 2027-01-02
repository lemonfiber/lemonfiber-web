/**
 * What finished work on the checks screen is redeemed for, as a suite stands it
 * in for a running lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { Deleting } from "../lib/deleting";
import type { Repaired, Undone } from "../lib/came";

/** What the offer named itself, which an agreement names back. */
export const agreement = "offer-7d0e5c63";

/** What can be put right, and nothing changed yet. */
export const offer: Repaired = {
  rehearsed: false,
  acted: false,
  agreement,
  beyond: [],
  mended: [],
  offered: [
    {
      check: "services.health",
      does: "Restart prowlarr, which has stopped answering its own health check.",
      effects: [],
      reversible: false,
    },
    {
      check: "storage.permissions",
      does: "Give the downloads folder to the user the services run as.",
      effects: ["Every file under the downloads folder changes owner."],
      reversible: true,
    },
  ],
};

/** What agreeing to one repair came to. */
export const carried: Repaired = {
  rehearsed: false,
  acted: true,
  agreement,
  beyond: [
    {
      check: "network.tunnel",
      remedy: {
        action: "Check the provider's account is still active.",
        detail: null,
      },
    },
  ],
  mended: [
    {
      outcome: { outcome: "fixed" },
      repair: {
        check: "services.health",
        does: "Restart prowlarr.",
        effects: [],
        reversible: false,
      },
    },
  ],
  offered: [],
};

/** The files an undo would delete for one title, before the curator is asked. */
export const deletingBlue: Deleting = {
  target: "lidarr",
  unit: { medium: "music", unit: "album" },
  title: "Blue",
  reference: "41",
  files: 10,
  bytes: 1_073_741_824,
};

/** What putting the last ask back would do, with nothing put back. */
export const wouldUndo: Undone = {
  rehearsed: true,
  offer: "undo:5b1c",
  reversed: [
    {
      target: "lidarr",
      action: {
        does: "unask",
        kept: "ask-41",
        reference: "41",
        unit: { medium: "music", unit: "album" },
        whole: true,
      },
    },
  ],
  left: [],
  deletes: [deletingBlue],
};

/** What putting the last repair back came to. */
export const undone: Undone = {
  rehearsed: false,
  reversed: [
    {
      target: "sonarr",
      action: {
        does: "restore",
        key: "downloadClient",
        value: "sabnzbd",
        wrote: "qbittorrent",
      },
    },
  ],
  left: [
    {
      target: "radarr",
      because: "Radarr is not answering, so nothing could be put back there.",
    },
  ],
};
