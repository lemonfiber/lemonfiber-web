import { describe, expect, it } from "vitest";
import { linesOf } from "../lib/came";
import { lossBefore, lossLines } from "../lib/losing";
import { startCame, unansweredReport } from "./installs";
import { resetMade, resetRead } from "./mended";

const lost = "The monitor of Komga goes, and its history goes with it.";
const started = startCame({ ...unansweredReport, watched: lost });

describe("what an act takes from the outside watcher", () => {
  it("is a line of what a start came to", () => {
    const came = started.at === "done" ? started.came : undefined;
    expect(came).toBeDefined();
    if (came !== undefined) expect(linesOf(came)).toContain(lost);
  });

  it("is no line where nothing is said of it, or nothing is known", () => {
    expect(lossLines({ kind: "unread" })).toStrictEqual([]);
    for (const report of [
      unansweredReport,
      { ...unansweredReport, watched: null },
      { ...unansweredReport, watched: "" },
    ]) {
      const one = startCame(report);
      expect(one.at === "done" ? lossLines(one.came) : undefined).toStrictEqual(
        [],
      );
    }
  });

  it("is read off the record a yes answers, and off no other", () => {
    expect(lossBefore([started], started.id)).toBe(lost);
    expect(lossBefore([started], "none")).toBeUndefined();
    expect(lossBefore([resetRead, resetMade], resetRead.id)).toBeUndefined();
    expect(
      lossBefore(
        [
          {
            id: "7",
            doing: "up",
            scoped: false,
            given: {},
            at: "under-way",
            job: "9",
          },
        ],
        "7",
      ),
    ).toBeUndefined();
  });
});
