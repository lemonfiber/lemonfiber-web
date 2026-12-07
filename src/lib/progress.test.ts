import { describe, expect, it } from "vitest";
import { progressOf, sameProgress } from "./progress";

describe("how far through a title a member is", () => {
  it("is whole seconds in", () => {
    expect(progressOf({ currentTime: 754.9, ended: false })).toStrictEqual({
      position: 754,
      ended: false,
    });
  });

  it("says nothing of a title not started", () => {
    expect(progressOf({ currentTime: 0, ended: false })).toBeUndefined();
    expect(progressOf({ currentTime: 0.6, ended: false })).toBeUndefined();
  });

  it("says a title played to the end is finished, where it ended", () => {
    expect(progressOf({ currentTime: 6960.2, ended: true })).toStrictEqual({
      position: 6960,
      ended: true,
    });
  });

  it("tells a report already sent from a new one", () => {
    const paused = { position: 754, ended: false };
    expect(sameProgress(paused, { position: 754, ended: false })).toBe(true);
    expect(sameProgress(paused, { position: 755, ended: false })).toBe(false);
    expect(sameProgress(paused, { position: 754, ended: true })).toBe(false);
    expect(sameProgress(paused, undefined)).toBe(false);
  });
});
