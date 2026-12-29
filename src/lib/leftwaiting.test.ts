import { describe, expect, it } from "vitest";
import { enteredKey, enteredStopped, tunnelKeyName } from "../api/entered";
import { plugins } from "../api/installs";
import { installed, wouldInstallWaiting, wouldUpdate } from "../api/plugs";
import type { Came, Lifecycle } from "./came";
import { secretsLeft } from "./leftwaiting";
import type { Waiting } from "./waiting";
import type { Work } from "./work";

const accountKey = "subtitle-fetch:account-key";
const { waiting } = wouldInstallWaiting;

/** A start that came to nothing worth naming. */
const ran: Lifecycle = {
  action: "up",
  command: ["docker", "compose", "up", "-d"],
  plan: {
    dropped: [],
    filtered: [],
    footprint: { estimated_mib: 64, unestimated: [] },
    forms: ["core"],
    profiles: ["core"],
    services: ["gluetun"],
  },
  rehearsed: false,
  restarts: [],
  services: [],
  stack_edits: [],
  status: 0,
};

/** Work that came to `came`. */
const done = (came: Came, given: Work["given"] = {}): Work => ({
  id: "7",
  doing: "up",
  scoped: false,
  given,
  at: "done",
  job: undefined,
  came,
});

const started = (held: readonly Waiting[]): Work =>
  done({ kind: "lifecycle", report: { ...ran, waiting: [...held] } });

describe("the secrets a piece of work left a service waiting for", () => {
  it("are each secret a start named, once, and no setting", () => {
    expect(secretsLeft(started([...waiting, ...waiting]), [])).toStrictEqual([
      accountKey,
    ]);
  });

  it("are none where a start held nothing back, or did not say", () => {
    expect(secretsLeft(started([]), [])).toStrictEqual([]);
    const silent = { ...ran };
    delete silent.waiting;
    expect(
      secretsLeft(done({ kind: "lifecycle", report: silent }), []),
    ).toStrictEqual([]);
  });

  it("are what an install or an update that was written left waiting, and none of a reading", () => {
    const install = { ...installed, waiting };
    for (const report of [
      { ...plugins, install },
      { ...plugins, update: { ...wouldUpdate, install } },
    ]) {
      expect(secretsLeft(done({ kind: "plugins", report }), [])).toStrictEqual([
        accountKey,
      ]);
    }
    for (const report of [
      { ...plugins, install: wouldInstallWaiting },
      plugins,
    ]) {
      expect(secretsLeft(done({ kind: "plugins", report }), [])).toStrictEqual(
        [],
      );
    }
  });

  it("are none of work of another kind, or that has not finished", () => {
    expect(
      secretsLeft(done({ kind: "settings", report: enteredKey }), []),
    ).toStrictEqual([]);
    expect(
      secretsLeft(
        {
          id: "7",
          doing: "up",
          scoped: false,
          given: {},
          at: "under-way",
          job: "5c63",
        },
        [],
      ),
    ).toStrictEqual([]);
  });

  it("leave out one entered since, and only once it is held", () => {
    const left = started([
      {
        service: "gluetun",
        wants: [{ kind: "secret", secret: tunnelKeyName }],
      },
    ]);
    const entered = (report: typeof enteredKey, secret: string): Work =>
      done({ kind: "settings", report }, { secret });
    const unheld = {
      ...enteredStopped,
      entered: enteredStopped.entered && {
        ...enteredStopped.entered,
        held: false,
      },
    };

    expect(secretsLeft(left, [entered(enteredKey, tunnelKeyName)])).toEqual([]);
    expect(secretsLeft(left, [entered(enteredKey, accountKey)])).toEqual([
      tunnelKeyName,
    ]);
    expect(
      secretsLeft(left, [entered(unheld as typeof enteredKey, tunnelKeyName)]),
    ).toEqual([tunnelKeyName]);
    expect(secretsLeft(left, [left])).toEqual([tunnelKeyName]);
  });
});
