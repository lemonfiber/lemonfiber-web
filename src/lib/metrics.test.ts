import { describe, expect, it } from "vitest";
import { bytes } from "./figures";
import { whenOf } from "./instant";
import { metricsReadout, targetEntry, type Metrics } from "./metrics";
import {
  gathered,
  refusing,
  scraped,
  unkept,
  unmonitored,
  unscraped,
} from "../api/health";
import * as m from "../paraglide/messages.js";

describe("where the metrics pipeline stands", () => {
  it("says where it stands, what it holds and where that is headed, and lists every service", () => {
    const told = metricsReadout(gathered);
    expect(told.lines).toStrictEqual([
      m.metrics_partial(),
      m.metrics_kept({
        held: bytes(52_428_800),
        days: 30,
        projected: bytes(314_572_800),
      }),
    ]);
    expect(told.entries.map((one) => one.head)).toStrictEqual([
      "sonarr",
      "radarr",
      "bazarr",
    ]);
  });

  it("says a store that cannot be written keeps nothing, and a machine not running the scraper", () => {
    expect(metricsReadout(unkept).lines.slice(0, 2)).toStrictEqual([
      m.metrics_unconfigured_store(),
      m.metrics_not_hosted(),
    ]);
  });

  it.each([
    ["healthy", m.metrics_healthy()],
    ["partial", m.metrics_partial()],
    ["stale", m.metrics_stale()],
    ["unconfigured", m.metrics_unconfigured()],
    ["unconfigured-store", m.metrics_unconfigured_store()],
    ["unheard-of", m.metrics_state_other()],
  ])("says %s as itself", (state, said) => {
    const [first] = metricsReadout({
      ...gathered,
      state: state as Metrics["state"],
    }).lines;
    expect(first).toBe(said);
  });
});

describe("one service", () => {
  it("says it answered, when, the series missing and what was dropped", () => {
    expect(targetEntry(scraped)).toStrictEqual({
      head: "sonarr",
      lines: [
        m.metrics_target_up(),
        m.metrics_scraped({ when: whenOf(1_791_400_500) }),
        m.metrics_missing({ series: "sonarr_queue_total" }),
        m.metrics_dropped({ count: 12 }),
      ],
    });
  });

  it("says it did not answer, and why", () => {
    expect(targetEntry(refusing).lines).toStrictEqual([
      m.metrics_target_down(),
      m.metrics_scraped({ when: whenOf(1_791_400_440) }),
      "The connection was refused.",
    ]);
  });

  it("says a service never scraped was never scraped, and one with no exporter is unmonitored", () => {
    expect(targetEntry(unscraped).lines).toStrictEqual([
      m.metrics_target_down(),
      m.metrics_never_scraped(),
    ]);
    expect(targetEntry(unmonitored).lines).toStrictEqual([
      m.metrics_target_unmonitored(),
    ]);
    expect(
      targetEntry({ service: "x", state: "lost" as "up", dropped: 0 }).lines,
    ).toStrictEqual([m.metrics_target_other(), m.metrics_never_scraped()]);
  });
});
