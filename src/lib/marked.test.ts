import { describe, expect, it } from "vitest";
import { markedFirst, markLines, markOn, markTag } from "./marked";
import { verdictLine } from "./proving";
import {
  leftRunning,
  stoppedAgain,
  stoppedUnlisted,
  withheld,
} from "../api/marks";
import * as m from "../paraglide/messages.js";

describe("a mark a proof that did not hold left on a service", () => {
  it("says a service left running, why it could not be stopped, each proof with what it came to, and what clears it", () => {
    expect(markLines(leftRunning, "Sonarr")).toStrictEqual([
      m.marked_running({ service: "Sonarr" }),
      m.marked_running_because({
        because: "Its container did not stop within 30 seconds.",
      }),
      m.marked_proof({ proof: "series-lookup", of: "sonarr" }),
      "Looking a series up answers with the series asked for.",
      m.plug_proof_failed({
        proof: "series-lookup",
        faults: "It answered with no series.",
      }),
      m.marked_until(),
    ]);
  });

  it("says a service stopped again by its id where it is given no other name", () => {
    const [proof] = stoppedAgain.proofs ?? [];
    expect(proof).toBeDefined();
    expect(markLines(stoppedAgain)).toStrictEqual([
      m.marked_stopped({ service: "prowlarr" }),
      m.marked_proof({ proof: "indexer-search", of: "prowlarr" }),
      "A search reaches every indexer it lists.",
      verdictLine("indexer-search", {
        outcome: "unproven",
        why: "The indexer did not answer.",
      }),
      m.marked_until(),
    ]);
  });

  it("says the proofs and the reason are not shown here where they are withheld, never that none failed", () => {
    expect(markLines(withheld(leftRunning), "Sonarr")).toStrictEqual([
      m.marked_running({ service: "Sonarr" }),
      m.marked_withheld_running(),
      m.marked_until(),
    ]);
    expect(markLines(withheld(stoppedAgain))).toStrictEqual([
      m.marked_stopped({ service: "prowlarr" }),
      m.marked_withheld(),
      m.marked_until(),
    ]);
    expect(
      markLines({ ...withheld(stoppedAgain), proofs: null }),
    ).toStrictEqual(markLines(withheld(stoppedAgain)));
  });

  it("gives no reason where a service left running is given none, and still names its proofs", () => {
    const unexplained = {
      ...leftRunning,
      stands: { is: "running" as const, because: null },
    };
    expect(markLines(unexplained, "Sonarr")).toStrictEqual([
      m.marked_running({ service: "Sonarr" }),
      ...markLines(leftRunning, "Sonarr").slice(2),
    ]);
  });

  it("puts those left running first, each kind in the order it was read", () => {
    const later = { ...leftRunning, service: "radarr" };
    expect(
      markedFirst([stoppedAgain, leftRunning, stoppedUnlisted, later]),
    ).toStrictEqual([leftRunning, later, stoppedAgain, stoppedUnlisted]);
  });

  it("finds the mark on a service by its id, and tags how it stands", () => {
    const marks = [stoppedAgain, leftRunning];
    expect(markOn(marks, "sonarr")).toBe(leftRunning);
    expect(markOn(marks, "radarr")).toBeUndefined();
    expect(markTag(leftRunning)).toBe(m.marked_tag_running());
    expect(markTag(withheld(stoppedAgain))).toBe(m.marked_tag_stopped());
  });
});
