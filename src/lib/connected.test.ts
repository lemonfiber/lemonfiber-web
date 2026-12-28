import type { Wiring } from "@lemonfiber/sdk-ts/contract";
import { describe, expect, it } from "vitest";
import { seeded } from "../api/seedings";
import { unconnected } from "./connected";

const states: readonly Wiring["state"][] = [
  { state: "wired" },
  { state: "drifted" },
  { state: "skipped", reason: "It was not running." },
  { state: "failed", detail: "It answered 500." },
  { state: "refused", reason: "Two share one folder." },
  { state: "conflicted", yours: "a", ours: "b" },
  { state: "observed", reason: "Mine." },
];

const wirings = states.map((state) => ({
  connection: state.state,
  state,
  severity: { severity: "informational" as const },
}));

describe("what a wiring pass left to be connected", () => {
  it("is each connection skipped, failed, refused or in conflict", () => {
    expect(unconnected(seeded(wirings))).toStrictEqual([
      "skipped",
      "failed",
      "refused",
      "conflicted",
    ]);
  });

  it("is nothing for a pass that only said what it would do", () => {
    expect(unconnected(seeded(wirings, true))).toStrictEqual([]);
  });

  it("is nothing for work that connects nothing", () => {
    expect(unconnected({ kind: "unread" })).toStrictEqual([]);
  });
});
