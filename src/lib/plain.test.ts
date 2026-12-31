import { describe, expect, it } from "vitest";
import { plain } from "./plain";

describe("somebody else's text", () => {
  it("loses the colours a service gives its own lines", () => {
    expect(plain("\u001b[0;39m\u001b[32m INFO\u001b[0;39m started")).toBe(
      " INFO started",
    );
  });

  it.each([
    ["a title ended by a bell", "\u001b]0;gotcha\u0007here"],
    ["a link ended by its own end", "\u001b]8;;file:///srv/a\u001b\\here"],
    ["a screen being cleared", "\u001b[2Jhere"],
    ["a lone escape", "\u001bhere"],
    ["a control character of one code point", "\u009bhere"],
    ["a turned direction", "\u202ehere"],
    ["a line separator", "\u2028here"],
  ])("loses %s", (_named, text) => {
    expect(plain(text)).toBe("here");
  });

  it.each([
    "café — naïve 日本語 👩‍👩‍👧 می‌خواهم",
    "a\ttab",
    "[2m] is what somebody wrote",
    "",
  ])("keeps %j as it was written", (text) => {
    expect(plain(text)).toBe(text);
  });
});
