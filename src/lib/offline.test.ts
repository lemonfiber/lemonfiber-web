import { describe, expect, it } from "vitest";
import {
  agreedStart,
  approvalsOf,
  approving,
  everyGiven,
  flipped,
  installsOf,
  movesOf,
  unansweredStart,
} from "./offline";
import { offeredStop } from "./restarting";
import { stepLine } from "./updated";
import * as m from "../paraglide/messages.js";
import type { Lifecycle } from "./came";
import type { PluginTaking } from "./plugged";
import type { Work } from "./work";

/** A media server's service taking the host's render devices. */
const rendering: PluginTaking = {
  service: "plex",
  shape: "render",
  grants: [],
  devices: ["/dev/dri"],
  grouped: true,
  approval: "render@plex",
};

/** A start that ran nothing for want of a yes to the install it offers. */
const report: Lifecycle = {
  action: "up",
  command: [],
  plan: {
    dropped: [],
    filtered: [],
    footprint: { estimated_mib: 64, unestimated: [] },
    forms: ["media"],
    profiles: ["media"],
    services: ["plex"],
  },
  rehearsed: false,
  restarts: [],
  services: [],
  stack_edits: [],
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

const startUnanswered: Work = {
  id: "12",
  doing: "up",
  scoped: false,
  given: { forms: [] },
  at: "done",
  job: undefined,
  came: { kind: "lifecycle", report },
};

/** A restart, which installs nothing. */
const restartOffered: Work = {
  ...startUnanswered,
  doing: "restart",
  came: {
    kind: "lifecycle",
    report: { ...report, action: "restart", rehearsed: true },
  },
};

describe("the parts of this build on offer", () => {
  it("names each install, or why it could not be read, and the approvals no shape names", () => {
    expect(
      installsOf([
        {
          plugin: "plex",
          taking: [rendering],
          approvals: ["render@plex", "token@plex"],
        },
        { plugin: "emby", why: "its manifest is not there" },
        { plugin: "jellyfin", why: null },
      ]),
    ).toStrictEqual([
      {
        plugin: "plex",
        line: m.offline_install({ plugin: "plex" }),
        more: [],
        taking: [rendering],
        besides: ["token@plex"],
      },
      {
        plugin: "emby",
        line: m.offline_unread({
          plugin: "emby",
          why: "its manifest is not there",
        }),
        more: [],
        taking: [],
        besides: [],
      },
      {
        plugin: "jellyfin",
        line: m.offline_install({ plugin: "jellyfin" }),
        more: [],
        taking: [],
        besides: [],
      },
    ]);
  });

  it("names each move in place by the service it takes the place of", () => {
    expect(
      movesOf([
        {
          plugin: "plex",
          service: "plex",
          taking: [rendering],
          approvals: ["render@plex"],
        },
        { plugin: "sonarr", service: "sonarr" },
      ]),
    ).toStrictEqual([
      {
        plugin: "plex",
        line: m.offline_move({ plugin: "plex", service: "plex" }),
        more: [],
        taking: [rendering],
        besides: [],
      },
      {
        plugin: "sonarr",
        line: m.offline_move({ plugin: "sonarr", service: "sonarr" }),
        more: [],
        taking: [],
        besides: [],
      },
    ]);
  });

  it("names an update of a plugin by the version it goes from, with what to know first", () => {
    const change = {
      service: "plex",
      current: "1.40",
      target: "1.41",
      jump: "minor",
      irreversible: true,
      refused: false,
      because: "it changes its library",
    } as const;
    const move = {
      plugin: "plex",
      service: "plex",
      from: "0.19.2",
      shipped_in: "0.19.2",
      withdrawn: "its image was replaced",
      interrupts: ["plex", "plex-adapter"],
      changes: [change],
    };

    expect(movesOf([move])).toStrictEqual([
      {
        plugin: "plex",
        line: m.offline_update({ plugin: "plex", from: "0.19.2" }),
        more: [
          m.offline_shipped({ release: "0.19.2" }),
          m.offline_withdrawn({ why: move.withdrawn }),
          m.offline_stops({ services: "plex, plex-adapter" }),
          stepLine(change),
        ],
        taking: [],
        besides: [],
      },
    ]);
  });

  it("says a part stays as it is where lemonfiber refuses a step of it", () => {
    const refused = {
      service: "plex",
      current: "1.41",
      target: "1.40",
      jump: "minor",
      irreversible: true,
      refused: true,
      because: "it goes back",
    } as const;
    const move = { plugin: "plex", service: "plex", changes: [refused] };

    expect(
      movesOf([{ ...move, from: "0.19.2" }, move]).map(({ line }) => line),
    ).toStrictEqual([
      m.offline_not_updated({ plugin: "plex", from: "0.19.2" }),
      m.offline_not_moved(move),
    ]);
  });

  it("asks each approval once, and waits until every one is given", () => {
    const parts = installsOf([
      { plugin: "plex", taking: [rendering], approvals: ["render@plex"] },
      { plugin: "other", approvals: ["render@plex", "token@other"] },
    ]);
    expect(approvalsOf(parts)).toStrictEqual(["render@plex", "token@other"]);
    expect(everyGiven(parts, ["render@plex"])).toBe(false);
    expect(everyGiven(parts, ["token@other", "render@plex"])).toBe(true);
    expect(everyGiven([], [])).toBe(true);
  });

  it("turns an approval on, and off again", () => {
    expect(flipped([], "render@plex")).toStrictEqual(["render@plex"]);
    expect(flipped(["render@plex"], "render@plex")).toStrictEqual([]);
  });

  it("carries approvals beside the offer only where any is given", () => {
    expect(approving({ offer: "o" }, [])).toStrictEqual({ offer: "o" });
    expect(approving({ offer: "o" }, ["render@plex"])).toStrictEqual({
      offer: "o",
      approved: ["render@plex"],
    });
  });
});

describe("a start that installed and started nothing for want of a yes", () => {
  it("is the question, and its yes is the same start answering the offer", () => {
    const unanswered = unansweredStart(startUnanswered);
    expect(unanswered?.offer).toBe("up:plex");
    expect(unanswered?.parts.map((part) => part.plugin)).toStrictEqual([
      "plex",
    ]);
    expect(
      unanswered && agreedStart(unanswered, ["render@plex"]),
    ).toStrictEqual({
      forms: [],
      offer: "up:plex",
      approved: ["render@plex"],
    });
  });

  const as = (changes: object): Work => ({
    ...startUnanswered,
    came: { kind: "lifecycle", report: { ...report, ...changes } },
  });

  it.each<[string, Work]>([
    ["a restart", restartOffered],
    ["a rehearsal", as({ rehearsed: true })],
    ["a start that ran", as({ command: ["docker"] })],
    ["a start that offered nothing", as({ installing: undefined })],
    ["a start whose install could not be read", as({ offer: null })],
    [
      "a start still under way",
      {
        id: "13",
        doing: "up",
        scoped: false,
        given: {},
        at: "under-way",
        job: "5c63",
      },
    ],
    [
      "a start that came back unread",
      { ...startUnanswered, came: { kind: "unread" } },
    ],
  ])("is not %s", (_what, work) => {
    expect(unansweredStart(work)).toBeUndefined();
  });

  it("names the parts a switch would install", () => {
    const switching: Work = {
      ...startUnanswered,
      doing: "switch",
      came: {
        kind: "lifecycle",
        report: {
          ...report,
          action: "switch",
          rehearsed: true,
          switched: { kept: [], started: ["plex"], stopped: [] },
        },
      },
    };
    expect(offeredStop(switching)?.parts.map((p) => p.plugin)).toStrictEqual([
      "plex",
    ]);
  });
});
