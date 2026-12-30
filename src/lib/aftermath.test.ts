import { describe, expect, it } from "vitest";
import {
  leftBy,
  leftBySteps,
  unsettledAfter,
  type Unsettled,
} from "./aftermath";
import type { Came, Lifecycle } from "./came";
import { readingOf, recordOf } from "./work";
import { moved } from "../api/lines";
import { filled } from "../api/substitutions";
import { madeInstall } from "../api/plugs";
import { removed } from "../api/removals";
import { wasReset } from "../api/resets";
import { madeSet } from "../api/values";
import * as m from "../paraglide/messages.js";

/** An act on the services that came to nothing worth naming. */
const plain: Lifecycle = {
  action: "stop",
  command: ["docker", "compose", "stop"],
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

const routes: Unsettled = {
  step: "The proxy's routes",
  why: "the proxy did not answer",
  remedy: {
    action: "Start the stack, which tries it again",
    detail: "lemonfiber up",
  },
};
const monitors: Unsettled = {
  step: "The outside watcher's monitors",
  why: "it refused the key",
  remedy: { action: "Give the watcher a key it takes" },
};
const unsettled = [routes, monitors];
const went = { ...moved, state: "updated" as const, halted: null };
const run = { service: "recyclarr", stop: "docker stop 3f2a9c0b1d4e" };

/** Every kind of outcome that can name a step that did not come through. */
const settling: readonly (readonly [string, Came, Came])[] = [
  [
    "a start",
    { kind: "lifecycle", report: plain },
    { kind: "lifecycle", report: { ...plain, unsettled } },
  ],
  [
    "a plugin's install",
    { kind: "plugins", report: madeInstall },
    { kind: "plugins", report: { ...madeInstall, unsettled } },
  ],
  [
    "a reset",
    { kind: "reset", report: wasReset },
    { kind: "reset", report: { ...wasReset, unsettled } },
  ],
  [
    "a setting changed",
    { kind: "settings", report: madeSet },
    { kind: "settings", report: { ...madeSet, unsettled } },
  ],
  [
    "an update",
    { kind: "update", report: went },
    { kind: "update", report: { ...went, unsettled } },
  ],
  [
    "a choice of filler",
    { kind: "substitution", report: filled },
    { kind: "substitution", report: { ...filled, unsettled } },
  ],
];

const recordedAs = (came: Came) =>
  readingOf(recordOf("1", "up", false, {}, { at: "settled", came }));

describe("a step after an act that did not come through", () => {
  it.each(settling)(
    "is named after %s with why and its way out, and nothing is added without one",
    (_, came, after) => {
      expect(leftBy(came)).toStrictEqual([]);
      expect(leftBy(after)).toStrictEqual([
        {
          said: m.left_step({
            step: "The proxy's routes",
            why: "the proxy did not answer",
          }),
          act: "Start the stack, which tries it again",
          commands: ["lemonfiber up"],
        },
        {
          said: m.left_step({
            step: "The outside watcher's monitors",
            why: "it refused the key",
          }),
          act: "Give the watcher a key it takes",
          commands: [],
        },
      ]);
    },
  );

  it.each(settling)(
    "leaves %s neither fully done nor failed, and says that it went through",
    (_, came, after) => {
      expect(recordedAs(came).state).toBe("known");
      expect(recordedAs(after)).toStrictEqual({
        state: "part",
        eyebrow: m.eyebrow_unsettled(),
        prose: m.work_unsettled(),
      });
    },
  );

  it("stands apart from an act that failed, which is headed as failed and never as one that went through", () => {
    const failed: Came = {
      kind: "lifecycle",
      report: { ...plain, status: 1, unsettled },
    };
    expect(recordedAs(failed)).toMatchObject({
      state: "stopped",
      eyebrow: m.eyebrow_failed(),
      prose: m.work_failed(),
    });
    expect(leftBy(failed).map(({ said }) => said)).toStrictEqual([
      m.left_step_failed({
        step: "The proxy's routes",
        why: "the proxy did not answer",
      }),
      m.left_step_failed({
        step: "The outside watcher's monitors",
        why: "it refused the key",
      }),
    ]);
  });

  it("is not said to come before a failure where only a part did not go through", () => {
    const part: Came = {
      kind: "lifecycle",
      report: {
        ...plain,
        unsettled,
        unstopped: [{ service: "sonarr", because: "it did not answer" }],
      },
    };
    expect(recordedAs(part).eyebrow).toBe(m.eyebrow_failed_part());
    expect(leftBy(part)[0]?.said).toBe(
      m.left_step({
        step: "The proxy's routes",
        why: "the proxy did not answer",
      }),
    );
  });

  it.each([
    "/srv/logs/plex.log",
    "Type this by hand:\nlemonfiber seed",
    "lemonfiber seed\nThe Matrix",
    "lemonfiber seed; other",
    "lemonfiber seed\r",
  ])("gives %j as where to look, and not as a command", (detail) => {
    const [left] = leftBySteps(
      [{ step: "Plex", why: "it is down", remedy: { action: "See", detail } }],
      false,
    );
    expect(left?.look).toBe(detail);
    expect(left?.commands).toStrictEqual([]);
  });

  it("is read off no other outcome", () => {
    expect(unsettledAfter({ kind: "unread" })).toStrictEqual([]);
    expect(leftBySteps([], false)).toStrictEqual([]);
  });
});

describe("a scheduled run that goes on after a stop", () => {
  const stopped: Came = {
    kind: "lifecycle",
    report: { ...plain, still_going: [run] },
  };
  const uninstalled: Came = {
    kind: "uninstall",
    report: { ...removed, still_going: [run] },
  };

  it.each([
    ["a stop", stopped],
    ["an uninstall", uninstalled],
  ])("is named after %s, with what ends it", (_, came) => {
    expect(leftBy(came)).toStrictEqual([
      {
        said: m.left_going({ service: "recyclarr" }),
        act: m.left_going_ends(),
        commands: ["docker stop 3f2a9c0b1d4e"],
        runs: "stop",
      },
    ]);
  });

  it("takes nothing from the act", () => {
    expect(recordedAs(stopped).state).toBe("known");
    expect(recordedAs(uninstalled)).toStrictEqual(
      recordedAs({ kind: "uninstall", report: removed }),
    );
  });
});
