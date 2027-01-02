import { describe, expect, it, vi } from "vitest";
import { cutOff, stopsOf } from "../lib/cutoff";
import { interruptsNothing } from "../lib/inflight";
import { coming, quietStack, unreachable } from "../api/inflights";
import { wouldInstall, wouldRemove, wouldUpdate } from "../api/plugs";
import {
  installMade,
  installRead,
  proveRead,
  removeRead,
  runRead,
  updateRead,
} from "./pluggings";
import { fillOffer, wouldFill } from "./fillings";
import { startCame, startUnanswered, unansweredReport } from "./installs";
import { finished, restartOffered } from "./fixture";
import type { Work } from "../lib/work";
import * as m from "../paraglide/messages.js";

/** A plugin's reading with what it stops changed. */
function reading(work: Work, changes: object): Work {
  return work.at === "done" && work.came.kind === "plugins"
    ? {
        ...work,
        came: { ...work.came, report: { ...work.came.report, ...changes } },
      }
    : work;
}

/** The restart rehearsed, as a switch that installs a part. */
const switching: Work =
  restartOffered.at === "done" && restartOffered.came.kind === "lifecycle"
    ? {
        ...restartOffered,
        doing: "switch",
        came: {
          kind: "lifecycle",
          report: {
            ...restartOffered.came.report,
            switched: { kept: [], started: [], stopped: ["sonarr"] },
            restarts: ["traefik", "sonarr"],
          },
        },
      }
    : restartOffered;

/** A choice of a filler read, with what it stops and starts again. */
const choosing = (stops: string[], restarts: string[]): Work => ({
  ...fillOffer,
  at: "done",
  job: undefined,
  came: {
    kind: "substitution",
    report: {
      ...wouldFill,
      substitution: { ...wouldFill.substitution, stops },
      restarts,
    },
  },
});

describe("what agreeing to an offer stops", () => {
  it.each<[string, Work, readonly string[]]>([
    ["a restart, what it restarts", restartOffered, ["gluetun", "sonarr"]],
    [
      "a switch, what it stops and what its installs restart, each once",
      switching,
      ["sonarr", "traefik"],
    ],
    [
      "a start, what its installs restart",
      startCame({ ...unansweredReport, restarts: ["traefik"] }),
      ["traefik"],
    ],
    [
      "a choice of a filler, what it takes out and what it starts again, each once",
      choosing(["qbittorrent"], ["seerr", "qbittorrent"]),
      ["qbittorrent", "seerr"],
    ],
    ["a choice that only writes the wiring", choosing([], []), []],
    ["a start over nothing running", startUnanswered, []],
    [
      "a plugin's install, what it restarts",
      reading(installRead, {
        install: { ...wouldInstall, restarts: ["sonarr"] },
      }),
      ["sonarr"],
    ],
    [
      "a plugin's update, its own services and what it restarts, each once",
      reading(updateRead, {
        update: {
          ...wouldUpdate,
          install: { ...wouldInstall, restarts: ["sonarr", "subfetch"] },
        },
      }),
      ["subfetch", "sonarr"],
    ],
    [
      "a plugin's removal, its own services",
      reading(removeRead, {
        removal: { ...wouldRemove, interrupts: ["subfetch"] },
      }),
      ["subfetch"],
    ],
    ["a removal that stops nothing", removeRead, []],
    ["a proving", proveRead, []],
    ["a recipe run", runRead, []],
    ["an install that was made", installMade, []],
    ["a start that ran", finished, []],
  ])("is, for %s", (_, work, stops) => {
    expect(stopsOf(work)).toStrictEqual(stops);
  });
});

describe("what an offer would interrupt", () => {
  it("is nothing, and nothing is asked, where it stops nothing", () => {
    const inflight = vi.fn(quietStack);
    expect(cutOff(inflight, [], "back")).toStrictEqual(interruptsNothing);
    expect(inflight).not.toHaveBeenCalled();
  });

  it("is each download in what it stops, with no letting them finish", () => {
    const inflight = vi.fn(() => coming);
    const told = cutOff(inflight, ["sonarr"], "back");
    expect(inflight).toHaveBeenCalledWith({ forms: [], services: ["sonarr"] });
    expect(told.said).toBe(m.inflight_interrupted());
    expect(told.finishing).toBe(false);
  });

  it("is never said to pick up again where what stops does not come back", () => {
    const told = cutOff(() => coming, ["sonarr"], "gone");
    expect(told.said).toBe(m.inflight_ended());
    expect(told.finishing).toBe(false);
  });

  it("is said to wait for the operator where a switch leaves the service stopped", () => {
    const told = cutOff(() => coming, ["sonarr"], "off");
    expect(told.said).toBe(m.inflight_left_off());
  });

  it("is said to be unknown where the stack cannot be asked, and the act stays offered", () => {
    const told = cutOff(() => unreachable, ["sonarr"], "back");
    expect(told.said).toBe(m.inflight_unknown());
    expect(told.ready).toBe(true);
  });
});
