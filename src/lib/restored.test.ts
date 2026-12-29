import { describe, expect, it } from "vitest";
import {
  choiceLines,
  isLeftToDecide,
  shutLines,
  standingChoice,
  type Choice,
} from "./restored";
import * as m from "../paraglide/messages.js";

const read: Choice = {
  name: "ana",
  choice: "household-keep-out",
  done: false,
  said: "ana is switched off at the next start.",
  offer: "keep-out:41ab",
};

describe("whether a restore left something to decide about the household", () => {
  it.each([
    ["nothing was read", undefined],
    ["nothing was restored", null],
    ["nobody is named", { why: null, remedy: "Start the stack" }],
    ["both lists are empty", { stuck: [], back: [] }],
  ])("is not so where %s", (_, restored) => {
    expect(isLeftToDecide(restored)).toBe(false);
  });

  it.each([
    ["the media server stays stopped", { why: "one account opens still" }],
    [
      "somebody could not be kept out",
      { stuck: [{ name: "bo", why: "It answered 500.", may_return: true }] },
    ],
    [
      "somebody comes back",
      { back: [{ name: "ana", administers: false, may_keep_out: true }] },
    ],
  ])("is so where %s", (_, restored) => {
    expect(isLeftToDecide(restored)).toBe(true);
  });
});

describe("why the media server stays stopped", () => {
  it("is each clause as a sentence of its own, and none that was left out", () => {
    expect(
      shutLines({ why: "bo can still sign in", remedy: "Try again" }),
    ).toStrictEqual([
      m.restored_clause({ clause: "bo can still sign in" }),
      m.restored_clause({ clause: "Try again" }),
    ]);
    expect(shutLines({ why: null })).toStrictEqual([]);
  });
});

describe("a choice about one person", () => {
  it("stands for a yes under the offer it was read with", () => {
    expect(standingChoice(read)).toStrictEqual({
      doing: "household-keep-out",
      name: "ana",
      offer: "keep-out:41ab",
      said: read.said,
    });
  });

  it.each([
    ["nothing was asked", undefined],
    ["it is made", { ...read, done: true }],
    ["it names no offer", { ...read, offer: null }],
  ])("stands for none where %s", (_, came) => {
    expect(standingChoice(came)).toBeUndefined();
  });

  it("says what it came to, and what to do next where there is something", () => {
    expect(choiceLines(read)).toStrictEqual([read.said]);
    expect(choiceLines({ ...read, next: "Start the stack." })).toStrictEqual([
      read.said,
      "Start the stack.",
    ]);
  });
});
