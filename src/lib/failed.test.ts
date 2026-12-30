import { describe, expect, it } from "vitest";
import { plan } from "../api/lines";
import { linesOf, type Came } from "./came";
import { failureOf } from "./failed";
import { listed } from "./listed";
import { piecesOf } from "./terms";
import { readingOf, type Work } from "./work";
import * as m from "../paraglide/messages.js";

type Lifecycle = Extract<Came, { readonly kind: "lifecycle" }>["report"];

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

const allWell = {
  rehearsed: false,
  overall: "healthy" as const,
  findings: [],
};

const run = (over: Partial<Lifecycle>): Came => ({
  kind: "lifecycle",
  report: { ...ran, ...over },
});
const updated = (over: Partial<typeof plan>): Came => ({
  kind: "update",
  report: { ...plan, confirmed: true, rehearsed: false, ...over },
});
const read = (doing: Work["doing"], came: Came) =>
  readingOf({
    id: "1",
    doing,
    scoped: false,
    given: {},
    at: "done",
    job: undefined,
    came,
  });

describe("an act whose command did not go through", () => {
  it.each(["up", "down", "switch", "restart", "pull"] as const)(
    "is headed as failed and never as finished, for %s",
    (doing) => {
      for (const status of [1, 137, null]) {
        expect(read(doing, run({ status }))).toMatchObject({
          state: "stopped",
          eyebrow: m.eyebrow_failed(),
          prose: m.work_failed(),
        });
      }
    },
  );

  it("is not one that went through, was rehearsed, was held back or waits for an answer", () => {
    expect(read("up", run({ status: 0 })).eyebrow).toBe(m.eyebrow_finished());
    for (const over of [
      { rehearsed: true },
      { held: "The stack was stopped on purpose." },
      { command: [] },
    ]) {
      expect(failureOf(run({ ...over, status: null }))).toBeUndefined();
    }
    expect(failureOf({ kind: "unread" })).toBeUndefined();
  });

  it("says a command that was cut off as one, and not a status", () => {
    expect(linesOf(run({ status: null }))).toContain(m.came_cut_off());
    expect(linesOf(run({ status: 1 }))).not.toContain(m.came_cut_off());
  });

  it("says what a switch was to start and stop, and never that it did", () => {
    const switched = { started: ["radarr"], stopped: ["sonarr"], kept: [] };
    const lines = linesOf(run({ status: 1, switched }));
    expect(lines).toContain(m.came_was_to_start({ names: "radarr" }));
    expect(lines).toContain(m.came_was_to_stop({ names: "sonarr" }));
    expect(lines).not.toContain(m.came_started({ names: "radarr" }));
    expect(lines).not.toContain(m.came_stopped({ names: "sonarr" }));
    expect(lines).toContain(m.came_switch_unsaid());
  });

  it("says that what a switch left out is stopped where the start is what failed", () => {
    const switched = { started: ["radarr"], stopped: ["sonarr"], kept: [] };
    for (const told of [
      { unstopped: [{ service: "radarr", because: "it did not answer" }] },
      { outside_fence: ["bazarr"] },
    ]) {
      const lines = linesOf(run({ status: 1, switched, ...told }));
      expect(lines).toContain(m.came_switch_unstarted());
      expect(lines).toContain(m.came_stopped({ names: "sonarr" }));
      expect(lines).toContain(m.came_was_to_start({ names: "radarr" }));
      expect(lines).not.toContain(m.came_switch_unsaid());
    }
    const none = { ...switched, stopped: [] };
    expect(linesOf(run({ status: 1, switched: none }))).toContain(
      m.came_switch_unstarted(),
    );
  });

  it("is headed as not all done where a part could not be claimed or stopped again", () => {
    for (const over of [
      { unclaimed: [{ service: "radarr", why: "it is somebody else's" }] },
      { unstopped: [{ service: "radarr", because: "it did not answer" }] },
    ]) {
      for (const doing of [
        "up",
        "down",
        "switch",
        "restart",
        "pull",
      ] as const) {
        expect(read(doing, run({ status: 0, ...over }))).toStrictEqual({
          state: "stopped",
          eyebrow: m.eyebrow_failed_part(),
          prose: m.work_failed_part(),
        });
      }
      expect(failureOf(run({ rehearsed: true, ...over }))).toBeUndefined();
      expect(failureOf(updated({ state: "updated", ...over }))).toBe("part");
    }
  });
});

describe("an act that ran nothing", () => {
  it("is said to have run nothing where it was held back", () => {
    const held = run({ held: "The stack was stopped on purpose." });
    expect(read("up", held)).toStrictEqual({
      state: "known",
      eyebrow: m.eyebrow_unrun(),
      prose: m.work_unrun(),
    });
  });

  it("names the parts a switch waits for a yes to, and no command", () => {
    const waits = run({
      command: [],
      offer: "installs-1",
      installing: [{ plugin: "seerr" }, { plugin: "cleanuparr" }],
    });
    expect(read("switch", waits)).toStrictEqual({
      state: "part",
      eyebrow: m.eyebrow_unrun(),
      prose: m.work_unanswered({ parts: listed(["seerr", "cleanuparr"]) }),
    });
    expect(linesOf(waits).join(" ")).not.toContain(
      m.came_command({ command: "" }).trim(),
    );
  });
});

describe("work that went through and still wants its reader", () => {
  it.each([
    ["broken", "stopped", m.eyebrow_broken(), m.overall_broken_prose()],
    ["unknown", "stopped", m.eyebrow_unchecked(), m.overall_unknown_prose()],
    ["degraded", "part", m.eyebrow_warned(), m.overall_degraded_prose()],
    [
      "wobbly",
      "part",
      m.standing_unrecognised(),
      m.overall_unrecognised_prose(),
    ],
  ])(
    "is a run of the checks that came to %s, headed by that",
    (overall, state, eyebrow, prose) => {
      const report = Object.assign({ ...allWell }, { overall });
      expect(read("diagnose", { kind: "doctor", report })).toStrictEqual({
        state,
        eyebrow,
        prose,
      });
      expect(linesOf({ kind: "doctor", report })).toStrictEqual([
        m.came_checks_shown(),
      ]);
    },
  );

  it("is not a run of the checks that found nothing, which is finished", () => {
    const well: Came = { kind: "doctor", report: allWell };
    expect(read("diagnose", well).eyebrow).toBe(m.eyebrow_finished());
  });

  it("is a choice of quality that waits for a yes, and never a failure", () => {
    const held: Came = Object.assign(
      { kind: "unread" as const },
      { kind: "quality", report: { rehearsed: false, disposition: "held" } },
    );
    expect(read("quality-set", held)).toStrictEqual({
      state: "part",
      eyebrow: m.eyebrow_held(),
      prose: m.work_held(),
    });
    expect(m.work_held()).toContain(m.panel_quality());
  });
});

describe("the command an act ran", () => {
  const command = ["docker", "compose", "-f", "/a b/$x.yml", "up", "it's"];
  const copied = `docker compose -f '/a b/$x.yml' up 'it'"'"'s'`;

  it("is quoted so that a copy of it runs the same", () => {
    expect(linesOf(run({ status: 0, command }))).toContain(
      m.came_command({ command: copied }),
    );
    expect(linesOf(run({ rehearsed: true, command }))).toContain(
      m.came_command_would({ command: copied }),
    );
    expect(linesOf(run({ status: 0, command }))).toContain(m.posix_line());
    expect(linesOf(run({ status: 0 }))).not.toContain(m.posix_line());
  });

  it("is shown with what Compose said, letter for letter", () => {
    const said = "no such service: `sonarr`";
    const [line] = linesOf(run({ status: 1, compose_said: said })).filter(
      (one) => one.includes("no such service"),
    );
    expect(piecesOf(line ?? "", undefined)).toStrictEqual([
      { text: said, code: true },
    ]);
  });

  it("is two for a switch that stops anything, the stop first", () => {
    const switched = {
      started: [],
      stopped: ["sonarr"],
      kept: [],
      stop_command: ["docker", "stop", "a b"],
    };
    const lines = linesOf(run({ status: 0, command, switched }));
    expect(lines.slice(-3)).toStrictEqual([
      m.came_command_stops({ command: "docker stop 'a b'" }),
      m.came_command_starts({ command: copied }),
      m.posix_line(),
    ]);
  });
});

describe("an update that did not go through", () => {
  it("is headed as failed where nothing was updated", () => {
    expect(read("update", updated({ state: "failed" }))).toMatchObject({
      state: "stopped",
      eyebrow: m.eyebrow_failed(),
    });
  });

  it("is headed as not all done where a part was, or the stack did not come back as it was", () => {
    for (const over of [
      { state: "partial" as const },
      { state: "updated" as const, halted: "The stack would not start again." },
    ]) {
      expect(read("update", updated(over))).toStrictEqual({
        state: "stopped",
        eyebrow: m.eyebrow_failed_part(),
        prose: m.work_failed_part(),
      });
    }
  });

  it("is not one that went through, or that was only read", () => {
    for (const came of [
      updated({ state: "updated", halted: null }),
      updated({ state: "partial", confirmed: false }),
      updated({ state: "failed", rehearsed: true }),
    ]) {
      expect(failureOf(came)).toBeUndefined();
    }
  });
});
