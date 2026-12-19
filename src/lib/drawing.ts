/**
 * One metrics dashboard drawn: each panel's series as lines over the range it
 * was drawn over, and the same series as words a person can read without the
 * chart.
 *
 * The core evaluates every query and answers points; nothing here asks the
 * store anything or works a figure out beyond the lowest, the highest and the
 * latest of the points it was handed.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { AN_HOUR, A_DAY } from "./instant";
import * as m from "../paraglide/messages.js";

/** One dashboard, drawn over a range. */
export type Dashboard = ByKind["metrics-dashboard"]["data"];

/** One panel of a dashboard, drawn. */
export type Drawn = Dashboard["panels"][number];

/** One series a panel draws. */
export type Series = Drawn["series"][number];

/** A range a dashboard can be drawn over, and what it is called. */
export interface Range {
  /** How far back it reaches, in whole seconds. */
  readonly seconds: number;
  /** What it is called. */
  readonly label: () => string;
}

/** Every range the console offers, shortest first. */
export const everyRange: readonly Range[] = [
  { seconds: AN_HOUR, label: m.drawn_range_hour },
  { seconds: A_DAY, label: m.drawn_range_day },
  { seconds: 7 * A_DAY, label: m.drawn_range_week },
  { seconds: 30 * A_DAY, label: m.drawn_range_month },
];

/**
 * The ranges a store keeping `days` can answer, and the range drawn now among
 * them where it is not one the console offers. Every range where how long it
 * keeps is not known, which the core refuses past what it keeps.
 */
export function rangesWithin(
  days: number | undefined,
  drawn: number | undefined,
): readonly Range[] {
  const kept =
    days === undefined
      ? everyRange
      : everyRange.filter((range) => range.seconds <= days * A_DAY);
  if (drawn === undefined || kept.some((range) => range.seconds === drawn)) {
    return kept;
  }
  const own: Range = {
    seconds: drawn,
    label: () => m.drawn_range_seconds({ count: drawn }),
  };
  return [...kept, own].sort((one, other) => one.seconds - other.seconds);
}

/** What a series is, by its labels, or that it is the panel's one series. */
export function seriesName(series: Series): string {
  const labels = Object.entries(series.labels);
  return labels.length === 0
    ? m.drawn_series_whole()
    : labels.map(([name, value]) => `${name}=${value}`).join(", ");
}

/** The latest, lowest and highest of a series' points. */
export interface Summary {
  readonly latest: number;
  readonly lowest: number;
  readonly highest: number;
}

/** A series summed up, or nothing where it has no point. */
export function summary(series: Series): Summary | undefined {
  const last = series.points.at(-1);
  if (last === undefined) return undefined;
  const values = series.points.map((point) => point.value);
  return {
    latest: last.value,
    lowest: Math.min(...values),
    highest: Math.max(...values),
  };
}

/** How many significant digits a figure keeps. */
const DIGITS = 4;

/** A figure as a person reads it, to as many digits as are worth reading. */
export function figure(value: number): string {
  return String(Number(value.toPrecision(DIGITS)));
}

/** Whether a panel draws a single point. */
export function draws(panel: Drawn): boolean {
  return panel.series.some((series) => series.points.length > 0);
}

/** How wide and how tall the chart is drawn, in its own units. */
export const WIDE = 600;
export const TALL = 160;

/** One series as the line a chart draws it with. */
export function lineOf(series: Series, panel: Drawn): string {
  const points = panel.series.flatMap((one) => one.points);
  const first = Math.min(...points.map((point) => point.at));
  const last = Math.max(...points.map((point) => point.at));
  const lowest = Math.min(...points.map((point) => point.value));
  const highest = Math.max(...points.map((point) => point.value));
  const across = last - first;
  const up = highest - lowest;
  return series.points
    .map((point, at) => {
      const x = across === 0 ? WIDE / 2 : ((point.at - first) / across) * WIDE;
      const y =
        up === 0 ? TALL / 2 : TALL - ((point.value - lowest) / up) * TALL;
      return `${at === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}
