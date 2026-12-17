import { describe, expect, it } from "vitest";
import {
  changedByCleaning,
  cleaning,
  everyCleaning,
  givenForClean,
  isCleaning,
  unapplied,
} from "./cleaning";
import { applied, awaiting, drawn } from "../api/cleanups";
import { titleOfDoing, type Work } from "./work";

describe("what the cleanup panel asks for", () => {
  it("is the three requests it makes, and nothing else", () => {
    expect(everyCleaning.every(isCleaning)).toBe(true);
    expect(isCleaning("space")).toBe(false);
  });

  // The plan is what is read before the yes, so nothing is asked first.
  it("asks nothing before it is sent", () => {
    expect(
      cleaning.question({ doing: "cleanup-apply", plan: drawn.id }),
    ).toBeUndefined();
  });

  it("sends the id of the plan read with a yes, and nothing with a plan or a proof", () => {
    expect(
      givenForClean({ doing: "cleanup-apply", plan: drawn.id }),
    ).toStrictEqual({ id: drawn.id });
    expect(givenForClean({ doing: "cleanup-plan" })).toStrictEqual({});
    expect(givenForClean({ doing: "cleanup-prove" })).toStrictEqual({});
  });
});

describe("the heading each request is recorded under", () => {
  it("is one of its own for each", () => {
    const titles = new Set(
      everyCleaning.map((doing) => titleOfDoing(doing, false)),
    );
    expect(titles.size).toBe(everyCleaning.length);
    expect(titles).not.toContain("");
  });
});

describe("whether the disk screen's cleanup has changed", () => {
  it("has once a request came back that was no rehearsal", () => {
    expect(changedByCleaning({ kind: "cleanup", report: applied })).toBe(true);
  });

  it("has not where the request was a rehearsal, or it was something else", () => {
    expect(
      changedByCleaning({
        kind: "cleanup",
        report: { ...awaiting, rehearsed: true },
      }),
    ).toBe(false);
    expect(changedByCleaning({ kind: "unread" })).toBe(false);
  });
});

describe("an apply that ended without applying", () => {
  const asked = {
    id: "1",
    doing: "cleanup-apply",
    scoped: false,
    given: { id: drawn.id },
  } as const;

  it("is one refused or failed, which has the plan read again", () => {
    const refused: Work = { ...asked, at: "declined", said: "No." };
    const failed: Work = { ...asked, at: "stopped", said: "It failed." };
    expect(unapplied(refused)).toBe(true);
    expect(unapplied(failed)).toBe(true);
  });

  it("is not one still running, one that came back, or anything but an apply", () => {
    const running: Work = { ...asked, at: "under-way", job: "j" };
    const done: Work = {
      ...asked,
      at: "done",
      job: "j",
      came: { kind: "cleanup", report: applied },
    };
    const plan: Work = {
      ...asked,
      doing: "cleanup-plan",
      at: "declined",
      said: "No.",
    };
    expect(unapplied(running)).toBe(false);
    expect(unapplied(done)).toBe(false);
    expect(unapplied(plan)).toBe(false);
  });
});
