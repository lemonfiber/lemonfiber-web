import { describe, expect, it } from "vitest";
import type { Came } from "./came";
import { failureOf, type Failure } from "./failed";

/** Work of one kind, holding only what grading it reads. */
const came = (kind: Came["kind"], report: object): Came =>
  Object.assign({ kind: "unread" as const }, { kind, report });

const reaching = (reach: string) => [{ consumer: "sonarr", reach: { reach } }];
const rotated = (settled: string, consumers: object[] = []) =>
  came("credentials", { rotated: { settled: { settled }, consumers } });
const held = (down: string, up = "holding") => ({
  client: "qbittorrent",
  answer: {
    answered: "held",
    down: { verdict: down },
    up: { verdict: up },
  },
});
const silent = { client: "sabnzbd", answer: { answered: "silent" } };
const limits = (...clients: object[]) =>
  came("bandwidth", { applied: true, clients });
const paused = (asked: string, ...now: (string | null)[]) =>
  came("pausing", { asked, clients: now.map((one) => ({ now: one })) });
const agreed = { confirmed: true, rehearsed: false };
const kept = { stopped: [], unstopped: [] };
const plugin = (report: object) =>
  came("plugins", { rehearsed: false, ...report });
const synced = (...outcomes: (string | null)[]) =>
  came("quality", {
    rehearsed: false,
    disposition: "synced",
    sync: outcomes.map((outcome) => ({
      applied: outcome === null ? null : { outcome },
    })),
  });
const upgraded = (...states: string[]) =>
  came("upgrade", {
    ...agreed,
    media: states.map((state) => ({ outcome: { state } })),
  });
const fetched = (...states: string[]) =>
  came("subtitles", {
    fetched: states.map((state) => ({ outcome: { state } })),
  });
const mended = (...outcomes: string[]) =>
  came("repair", {
    mended: outcomes.map((outcome) => ({ outcome: { outcome } })),
  });

describe("how far short an act fell", () => {
  it.each<[string, Came, Failure | undefined]>([
    [
      "a wiring that left a service running",
      came("seed", { rehearsed: false, unstopped: [{}] }),
      "part",
    ],
    [
      "a rehearsed wiring",
      came("seed", { rehearsed: true, unstopped: [{}] }),
      undefined,
    ],
    ["a wiring", came("seed", { rehearsed: false }), undefined],
    ["repairs that all held", mended("fixed", "fixed"), undefined],
    ["repairs of which one did not", mended("fixed", "fix_failed"), "part"],
    ["a repair that stopped partway", mended("stopped"), "whole"],
    ["a reading of repairs", mended(), undefined],
    [
      "a reset that left a service running",
      came("reset", { confirmed: true, unstopped: [{}] }),
      "part",
    ],
    [
      "a reset that left a connection",
      came("reset", { confirmed: true, not_put_back: [{}] }),
      "part",
    ],
    ["a reset", came("reset", { confirmed: true }), undefined],
    [
      "a reading of a reset",
      came("reset", { confirmed: false, not_put_back: [{}] }),
      undefined,
    ],
    [
      "somebody taken out nowhere",
      came("removal", { ...agreed, revoked: "nothing" }),
      "whole",
    ],
    [
      "somebody taken out of the media server alone",
      came("removal", { ...agreed, revoked: "media-server-only" }),
      "part",
    ],
    [
      "somebody taken out everywhere",
      came("removal", { ...agreed, revoked: "everywhere" }),
      undefined,
    ],
    [
      "a reading of taking somebody out",
      came("removal", { ...agreed, confirmed: false, revoked: "nothing" }),
      undefined,
    ],
    [
      "a rehearsal of taking somebody out",
      came("removal", { ...agreed, rehearsed: true, revoked: "nothing" }),
      undefined,
    ],
    ["a credential refused", rotated("refused"), "whole"],
    ["a credential nobody could prove", rotated("replaced-unproven"), "part"],
    [
      "a credential one service still holds the old of",
      rotated("replaced", reaching("failed")),
      "part",
    ],
    [
      "a credential replaced everywhere",
      rotated("replaced", reaching("pending")),
      undefined,
    ],
    ["a rehearsed credential", rotated("rehearsed"), undefined],
    ["a reading of the credentials", came("credentials", {}), undefined],
    [
      "a setting refused",
      came("config", { rehearsed: false, review: { stance: "blocked" } }),
      "whole",
    ],
    [
      "a setting one service did not take",
      came("config", { rehearsed: false, consumers: reaching("failed") }),
      "part",
    ],
    ["a setting", came("config", { rehearsed: false }), undefined],
    [
      "a rehearsed setting",
      came("config", { rehearsed: true, review: { stance: "blocked" } }),
      undefined,
    ],
    [
      "a service's setting whose service did not restart",
      came("settings", {
        change: { ...kept, applied: true, unrestarted: "it did not answer" },
      }),
      "part",
    ],
    [
      "a reading of a service's setting",
      came("settings", {
        change: { ...kept, applied: false, unrestarted: "nothing was asked" },
      }),
      undefined,
    ],
    [
      "a service's setting nobody could prove",
      came("settings", {
        change: { ...kept, applied: true, unasked: "it did not answer" },
      }),
      "part",
    ],
    [
      "a secret a proof did not hold for",
      came("settings", {
        entered: { ...kept, held: true, stopped: ["sonarr"] },
      }),
      "part",
    ],
    [
      "a secret whose service could not be stopped again",
      came("settings", { entered: { ...kept, held: true, unstopped: [{}] } }),
      "part",
    ],
    [
      "a secret entered",
      came("settings", { entered: { ...kept, held: true } }),
      undefined,
    ],
    ["a reading of the settings", came("settings", {}), undefined],
    ["a pause every client took", paused("pause", "stopped"), undefined],
    ["a pause one client took", paused("pause", "stopped", null), "part"],
    ["a resume no client took", paused("resume", "stopped"), "whole"],
    [
      "a rehearsed pause",
      came("pausing", {
        rehearsed: true,
        asked: "pause",
        clients: [{ now: null }],
      }),
      undefined,
    ],
    ["limits every client holds to", limits(held("holding")), undefined],
    [
      "a limit a client ignores",
      limits(held("ignored"), held("holding")),
      "part",
    ],
    [
      "a limit a client overruns",
      limits(held("holding", "overrunning"), held("holding")),
      "part",
    ],
    ["limits no client answered to", limits(silent), "whole"],
    [
      "limits beside a client that was stopped",
      limits({ ...held("holding"), pulling: "stopped" }, held("holding")),
      "part",
    ],
    [
      "a reading of the limits",
      came("bandwidth", { applied: false, clients: [silent] }),
      undefined,
    ],
    [
      "room got back in part",
      came("space", {
        reclaimed: { rehearsed: false, gone: ["a"], left: [{}] },
      }),
      "part",
    ],
    [
      "no room got back",
      came("space", { reclaimed: { rehearsed: false, gone: [], left: [{}] } }),
      "whole",
    ],
    [
      "a rehearsal of getting room back",
      came("space", { reclaimed: { rehearsed: true, gone: [], left: [{}] } }),
      undefined,
    ],
    ["a reading of the disk", came("space", {}), undefined],
    [
      "forgetting that left a file",
      came("stored", { removal: { state: "done", gone: ["a"], left: [{}] } }),
      "part",
    ],
    [
      "forgetting",
      came("stored", { removal: { state: "done", gone: ["a"], left: [] } }),
      undefined,
    ],
    [
      "a reading of what is kept",
      came("stored", { removal: { state: "not-asked" } }),
      undefined,
    ],
    [
      "a stack taken off in part",
      came("uninstall", { removal: { state: "partial", gone: ["a"] } }),
      "part",
    ],
    [
      "a stack nothing of which went",
      came("uninstall", { removal: { state: "partial", gone: [] } }),
      "whole",
    ],
    [
      "a stack taken off",
      came("uninstall", { removal: { state: "complete", gone: ["a"] } }),
      undefined,
    ],
    [
      "a plugin's update that was put back",
      plugin({ update: { restored: {} } }),
      "whole",
    ],
    [
      "a plugin's proof that did not hold",
      plugin({ proof: { asked: true, cleared: false } }),
      "whole",
    ],
    [
      "a plugin's proof that held",
      plugin({ proof: { asked: true, cleared: true } }),
      undefined,
    ],
    [
      "a plugin's install that was put back",
      plugin({ install: { recorded: false, reversed: {} } }),
      "whole",
    ],
    ["a plugin's install", plugin({ install: { recorded: true } }), undefined],
    [
      "a plugin's removal that left something",
      plugin({ removal: { removed: true, went_back: { left: [{}] } } }),
      "part",
    ],
    [
      "a plugin's removal",
      plugin({ removal: { removed: true, went_back: { left: [] } } }),
      undefined,
    ],
    [
      "a rehearsed update of a plugin",
      plugin({ rehearsed: true, update: { restored: {} } }),
      undefined,
    ],
    [
      "a choice of what fills a role that a service did not follow",
      came("substitution", { applied: true, unran: [{}] }),
      "part",
    ],
    [
      "a choice of what fills a role",
      came("substitution", { applied: true }),
      undefined,
    ],
    [
      "a reading of a choice of what fills a role",
      came("substitution", { applied: false, unran: [{}] }),
      undefined,
    ],
    [
      "a quality that waits for a yes",
      came("quality", { rehearsed: false, disposition: "held" }),
      undefined,
    ],
    ["a quality one curator refused", synced("written", "refused"), "part"],
    ["a quality every curator refused", synced("refused", null), "whole"],
    ["a quality every curator took", synced("written"), undefined],
    [
      "a quality recorded with nothing to sync",
      came("quality", { rehearsed: false, disposition: "synced" }),
      undefined,
    ],
    [
      "a quality recorded",
      came("quality", { rehearsed: false, disposition: "recorded" }),
      undefined,
    ],
    [
      "a rehearsed quality",
      came("quality", { rehearsed: true, disposition: "held" }),
      undefined,
    ],
    ["an upgrade every service took", upgraded("started"), undefined],
    [
      "an upgrade one service had nothing for",
      upgraded("started", "not-started"),
      undefined,
    ],
    ["an upgrade one service refused", upgraded("started", "failed"), "part"],
    ["an upgrade its service refused", upgraded("failed"), "whole"],
    ["an upgrade nothing started for", upgraded("not-started"), "whole"],
    ["an upgrade of nothing", upgraded(), "whole"],
    [
      "an unconfirmed upgrade",
      came("upgrade", { confirmed: false, rehearsed: false, media: [{}] }),
      undefined,
    ],
    [
      "a rehearsed upgrade",
      came("upgrade", { confirmed: true, rehearsed: true, media: [{}] }),
      undefined,
    ],
    [
      "a music format its service refused",
      came("music", { outcome: { state: "failed" } }),
      "part",
    ],
    [
      "a music format",
      came("music", { outcome: { state: "started" } }),
      undefined,
    ],
    ["subtitles one item got", fetched("fetched", "unanswered"), "part"],
    ["subtitles nothing got", fetched("unanswered"), "whole"],
    ["a reading of the subtitles", came("subtitles", {}), undefined],
    [
      "a takeover refused",
      came("adoption", { rehearsed: false, refusal: "two projects" }),
      "whole",
    ],
    [
      "a rehearsed takeover",
      came("adoption", { rehearsed: true, refusal: "two projects" }),
      undefined,
    ],
    ["a stack beside another", came("beside", { rehearsed: false }), undefined],
    [
      "records carried in part",
      came("import", {
        rehearsed: false,
        stance: "applied",
        carried: [{}],
        not_carried: [{}],
      }),
      "part",
    ],
    [
      "a reading of the records",
      came("import", {
        rehearsed: false,
        stance: "pending",
        carried: [],
        not_carried: [{}],
      }),
      undefined,
    ],
    [
      "a setup replaced in part",
      came("replacement", {
        rehearsed: false,
        stopped: ["a"],
        still_running: ["b"],
      }),
      "part",
    ],
    ["a hand-off that failed", came("handoff", { state: "failed" }), "whole"],
    [
      "a hand-off to nobody",
      came("handoff", { state: "unprovisioned" }),
      "whole",
    ],
    ["a hand-off", came("handoff", { state: "ready" }), undefined],
    ["a walk that failed", came("walkthrough", { state: "failed" }), "whole"],
    ["a walk", came("walkthrough", { state: "complete" }), undefined],
  ])("is read for %s", (_, work, short) => {
    expect(failureOf(work)).toBe(short);
  });
});
