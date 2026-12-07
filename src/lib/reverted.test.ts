import { describe, expect, it } from "vitest";
import { linesOf } from "./came";
import { resetLines } from "./reverted";
import { resetOffer, wasReset, wouldReset } from "../api/resets";
import * as m from "../paraglide/messages.js";

const tls = { plugin: "lf-guard-tls", service: "guard" };
const dns = { plugin: "lf-guard-dns", service: "resolver" };
const why = "The plugin is not installed.";

describe("what a full reset would revert", () => {
  it("names itself, each edit with what goes, each connection and each guard", () => {
    expect(resetLines(wouldReset)).toStrictEqual([
      m.came_rehearsed(),
      m.reading_named({ offer: resetOffer }),
      m.came_reset_file({ path: "compose.override.yml" }),
      "- PUID: 1001\n+ PUID: 1000",
      m.came_reset_file_unseen({ path: "sonarr/config.xml" }),
      m.came_reset_connections({ connections: "sonarr → prowlarr" }),
      m.came_reset_guard_would_move(tls),
      m.came_reset_guard_would_stay_why({ ...dns, why }),
    ]);
  });

  it("says there is nothing of the operator's to revert", () => {
    expect(
      resetLines({
        ...wouldReset,
        reverted: [],
        reverted_connections: [],
        guards: [],
      }),
    ).toStrictEqual([
      m.came_rehearsed(),
      m.reading_named({ offer: resetOffer }),
      m.came_reset_nothing(),
    ]);
  });

  it("names no guard where the reading carries none", () => {
    const { guards, ...unguarded } = wouldReset;
    expect(guards).toHaveLength(2);
    expect(resetLines(unguarded)).toStrictEqual(
      resetLines({ ...wouldReset, guards: [] }),
    );
  });
});

describe("what a full reset reverted", () => {
  it("says everything is back, and what went", () => {
    expect(resetLines(wasReset)).toStrictEqual([
      m.came_reset_done(),
      m.came_reset_file_done({ path: "compose.override.yml" }),
      "- PUID: 1001\n+ PUID: 1000",
      m.came_reset_file_unseen_done({ path: "sonarr/config.xml" }),
      m.came_reset_connections_done({ connections: "sonarr → prowlarr" }),
      m.came_reset_guard_moved(tls),
      m.came_reset_guard_stays_why({ ...dns, why }),
    ]);
  });

  it("says a guard stays on offer where lemonfiber gives no reason", () => {
    const guard = { ...dns, taken: false };
    expect(resetLines({ ...wasReset, guards: [guard] }).at(-1)).toBe(
      m.came_reset_guard_stays(dns),
    );
    expect(resetLines({ ...wouldReset, guards: [guard] }).at(-1)).toBe(
      m.came_reset_guard_would_stay(dns),
    );
  });

  it("is what a record of one lists", () => {
    expect(linesOf({ kind: "reset", report: wasReset })).toStrictEqual(
      resetLines(wasReset),
    );
  });
});
