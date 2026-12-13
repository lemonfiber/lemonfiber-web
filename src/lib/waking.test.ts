import { describe, expect, it } from "vitest";
import { BROWSER_PUSH, wakingOn } from "./waking";
import type { ValueRead, Values } from "./values";

/** The settings read naming browser waking as `setting` says. */
const reading = (setting?: Partial<ValueRead>): Values => ({
  rehearsed: false,
  secrets: [],
  waiting: [],
  settings:
    setting === undefined
      ? []
      : [
          {
            name: BROWSER_PUSH,
            readers: [],
            whose: { of: "core" },
            default: "off",
            ...setting,
          },
        ],
});

describe("whether a browser may be woken", () => {
  it("is on where the operator's value reads as on, as the core reads it", () => {
    for (const value of ["on", "TRUE", "yes", "1", '"on"', "'Yes'"]) {
      expect(wakingOn(reading({ value })), value).toBe(true);
    }
  });

  it("is off where the operator's value reads as anything else", () => {
    for (const value of ["off", "false", "", '"on', "maybe"]) {
      expect(wakingOn(reading({ value })), value).toBe(false);
    }
  });

  it("falls back on the core's default where no value is recorded", () => {
    expect(wakingOn(reading({}))).toBe(false);
    expect(wakingOn(reading({ value: null, default: "on" }))).toBe(true);
    expect(wakingOn(reading({ default: null }))).toBe(false);
  });

  it("is unknown where the read does not name the setting", () => {
    expect(wakingOn(reading())).toBeUndefined();
  });
});
