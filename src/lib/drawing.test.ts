import { describe, expect, it } from "vitest";
import {
  TALL,
  WIDE,
  draws,
  everyRange,
  figure,
  lineOf,
  rangesWithin,
  seriesName,
  summary,
  type Drawn,
} from "./drawing";
import { A_DAY } from "./instant";
import { drawnStack } from "../api/health";
import * as m from "../paraglide/messages.js";

/** A panel of the drawn stack dashboard, by where it stands. */
const panel = (at: number): Drawn => {
  const found = drawnStack.panels[at];
  if (found === undefined) throw new Error(`no panel ${String(at)}`);
  return found;
};

const [up, scrape, queue] = [panel(0), panel(1), panel(2)];

/** The line one series of a panel is drawn with. */
const line = (drawn: Drawn, at: number): string => {
  const series = drawn.series[at];
  if (series === undefined) throw new Error(`no series ${String(at)}`);
  return lineOf(series, drawn);
};

describe("the ranges a dashboard can be drawn over", () => {
  it("are every range where how long the store keeps is not known", () => {
    expect(rangesWithin(undefined, undefined)).toBe(everyRange);
  });

  it("reach no further back than the store keeps", () => {
    expect(rangesWithin(1, 3600).map((range) => range.seconds)).toStrictEqual(
      everyRange
        .filter((range) => range.seconds <= A_DAY)
        .map((range) => range.seconds),
    );
  });

  it("hold the range drawn now among them, where it is not one offered", () => {
    const ranges = rangesWithin(30, 900);
    const own = ranges.find((range) => range.seconds === 900);
    expect(own?.label()).toBe(m.drawn_range_seconds({ count: 900 }));
    expect(ranges.map((range) => range.seconds)).toStrictEqual(
      [...everyRange.map((range) => range.seconds), 900].sort(
        (one, other) => one - other,
      ),
    );
  });

  it("each say how far back they reach", () => {
    expect(everyRange.map((range) => range.label())).toStrictEqual([
      m.drawn_range_hour(),
      m.drawn_range_day(),
      m.drawn_range_week(),
      m.drawn_range_month(),
    ]);
  });
});

describe("one series", () => {
  it("is named by its labels, or as the panel's one line where it has none", () => {
    expect(seriesName({ labels: { job: "sonarr", at: "a" }, points: [] })).toBe(
      "job=sonarr, at=a",
    );
    expect(seriesName({ labels: {}, points: [] })).toBe(m.drawn_series_whole());
  });

  it("sums up to its latest, lowest and highest point, or nothing without one", () => {
    expect(
      summary({
        labels: {},
        points: [
          { at: 1, value: 3 },
          { at: 2, value: 9 },
          { at: 3, value: 5 },
        ],
      }),
    ).toStrictEqual({ latest: 5, lowest: 3, highest: 9 });
    expect(summary({ labels: {}, points: [] })).toBeUndefined();
  });

  it("is said to as many digits as are worth reading", () => {
    expect(figure(0.012_345)).toBe("0.01235");
    expect(figure(1)).toBe("1");
    expect(figure(123_456)).toBe("123500");
  });
});

describe("one panel", () => {
  it("draws where a series holds a point, and not where none does", () => {
    expect(draws(up)).toBe(true);
    expect(draws(queue)).toBe(false);
  });

  it("draws each series across the whole chart, lowest at the bottom", () => {
    expect(line(up, 0)).toBe(`M0.0,0.0 L${WIDE.toFixed(1)},${TALL.toFixed(1)}`);
    expect(line(up, 1)).toBe(`M0.0,0.0 L${WIDE.toFixed(1)},0.0`);
  });

  it("draws a single point in the middle", () => {
    expect(line(scrape, 0)).toBe(
      `M${(WIDE / 2).toFixed(1)},${(TALL / 2).toFixed(1)}`,
    );
  });
});
