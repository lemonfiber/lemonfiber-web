import { describe, expect, it } from "vitest";
import { bytes } from "./figures";
import { whenOf } from "./instant";
import { proofLines } from "./automations";
import {
  dashboardEntry,
  dashboardsReadout,
  metricsReadout,
  targetEntry,
  type Metrics,
} from "./metrics";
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
      ...proofLines(gathered.proof),
      m.metrics_kept({
        held: bytes(52_428_800),
        days: 30,
        projected: bytes(314_572_800),
      }),
      m.metrics_renderer_held({ service: "grafana" }),
    ]);
    expect(told.entries.map((one) => one.head)).toStrictEqual([
      "sonarr",
      "radarr",
      "bazarr",
    ]);
  });

  it("says a store that cannot be written keeps nothing, and a machine not running the scraper", () => {
    const told = metricsReadout(unkept).lines;
    expect(told[0]).toBe(m.metrics_unconfigured_store());
    expect(told).toContain(m.metrics_not_hosted());
  });

  it("says a renderer holding dashboards not as generated, naming them", () => {
    expect(metricsReadout(unkept).lines.at(-1)).toBe(
      m.metrics_renderer_drifted({
        service: "grafana",
        dashboards: "Saved by hand",
      }),
    );
  });

  it("says a renderer naming no drifted dashboard holds them", () => {
    expect(
      metricsReadout({
        ...gathered,
        renderer: { service: "grafana" },
      }).lines.at(-1),
    ).toBe(m.metrics_renderer_held({ service: "grafana" }));
  });

  it("says nothing of a renderer where none is settled", () => {
    expect(metricsReadout({ ...gathered, renderer: null }).lines.at(-1)).toBe(
      m.metrics_kept({
        held: bytes(52_428_800),
        days: 30,
        projected: bytes(314_572_800),
      }),
    );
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

describe("the dashboards generated from the stack", () => {
  it("lists each one, opening where this console draws it", () => {
    const told = dashboardsReadout(gathered);
    expect(told.lines).toStrictEqual([]);
    expect(told.entries).toStrictEqual([
      {
        head: "Stack",
        lines: [
          m.metrics_dashboard_draws(),
          m.metrics_dashboard_address({
            address: "https://localhost:8443/metrics/stack",
          }),
        ],
        opens: {
          label: m.metrics_dashboard_open({ title: "Stack" }),
          path: "/metrics/stack",
        },
        code: {
          text: "https://localhost:8443/metrics/stack",
          label: m.metrics_dashboard_code({ title: "Stack" }),
        },
      },
      {
        head: "Sonarr",
        lines: [
          m.metrics_dashboard_empty({ panels: "Queue" }),
          m.metrics_dashboard_drifted(),
          m.metrics_dashboard_address({
            address: "https://localhost:8443/metrics/sonarr",
          }),
        ],
        opens: {
          label: m.metrics_dashboard_open({ title: "Sonarr" }),
          path: "/metrics/sonarr",
        },
        code: {
          text: "https://localhost:8443/metrics/sonarr",
          label: m.metrics_dashboard_code({ title: "Sonarr" }),
        },
      },
    ]);
  });

  it("says there are none, and why no dashboard has an address", () => {
    expect(dashboardsReadout(unkept).lines).toStrictEqual([
      m.metrics_dashboards_none(),
      unkept.unaddressed,
    ]);
  });

  it("gives no address, and no code, where the reading carries none", () => {
    const entry = dashboardEntry({
      name: "stack",
      title: "Stack",
      drifted: false,
    });
    expect(entry.lines).toStrictEqual([m.metrics_dashboard_draws()]);
    expect(entry.code).toBeUndefined();
  });
});
