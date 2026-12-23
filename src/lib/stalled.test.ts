import { describe, expect, it } from "vitest";
import { stalledOf } from "./stalled";
import { faultToMembers, markedToMembers } from "../api/obstacles";
import type { Able } from "./able";

/** What a member's session may use, with `stalled` as the read named it. */
const able = (stalled?: Able["stalled"]): Able => ({
  scope: "member",
  capabilities: {},
  ...(stalled === undefined ? {} : { stalled }),
});

describe("which of a member's acts is not working right now", () => {
  it("is what the read named for that act", () => {
    const read = able([
      { act: "play", obstacle: markedToMembers },
      { act: "sign-in", obstacle: faultToMembers },
    ]);

    expect(stalledOf(read, "play")).toEqual(markedToMembers);
    expect(stalledOf(read, "sign-in")).toEqual(faultToMembers);
  });

  it("is nothing for an act the read does not name", () => {
    const read = able([{ act: "play", obstacle: markedToMembers }]);

    expect(stalledOf(read, "ask")).toBeUndefined();
    expect(stalledOf(read, "live-tv")).toBeUndefined();
  });

  it("is nothing where the read names no act, or nothing was read", () => {
    expect(stalledOf(able(), "play")).toBeUndefined();
    expect(stalledOf(able([]), "play")).toBeUndefined();
    expect(stalledOf(undefined, "play")).toBeUndefined();
  });
});
