import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import Drawn from "./Drawn.svelte";
import { drawnStack } from "../api/health";
import * as m from "../paraglide/messages.js";

const answered = { kind: "answered", secondsAgo: 6 } as const;

/** The stack dashboard drawn, with how long the store keeps. */
const drawn = (
  extra: Partial<{
    onrange: (name: string, seconds: number) => void;
    onback: (path: string, event: MouseEvent) => void;
    keep: number;
  }> = {},
) => {
  render(Drawn, {
    named: "stack",
    dashboard: { ok: true, value: drawnStack },
    freshness: answered,
    ...extra,
  });
};

/** A panel, by its title. */
const panel = (title: string): HTMLElement =>
  screen.getByRole("region", { name: title });

describe("a dashboard drawn", () => {
  it("is titled as the dashboard is, with each panel's query", () => {
    drawn();
    expect(screen.getByRole("region", { name: "Stack" })).toBeVisible();
    expect(within(panel("Up")).getByText("up")).toBeVisible();
  });

  it("says what each line of a chart came to in words, and hides the chart from a screen reader", () => {
    drawn();
    const up = panel("Up");
    const table = within(up).getByRole("table", { name: "Up" });
    const rows = within(table).getAllByRole("row");
    expect(rows.map((row) => row.textContent)).toStrictEqual([
      expect.stringContaining(m.drawn_series()),
      expect.stringContaining("job=sonarr"),
      expect.stringContaining("job=radarr"),
    ]);
    expect(up.querySelector("svg.chart")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(up.querySelectorAll("path.line")).toHaveLength(3);
  });

  it("says a panel drew nothing, rather than drawing an empty chart", () => {
    drawn();
    const queue = panel("Queue");
    expect(within(queue).getByText(m.drawn_nothing())).toBeVisible();
    expect(queue.querySelector("svg.chart")).toBeNull();
  });

  it("says why a panel's query was refused", () => {
    drawn();
    expect(
      within(panel("Broken")).getByText(
        m.drawn_refused({ why: "The query does not parse." }),
      ),
    ).toBeVisible();
  });

  it("is drawn over another range when one is taken", async () => {
    const onrange = vi.fn();
    drawn({ onrange, keep: 30 });
    const ranges = screen.getByRole("radiogroup", { name: m.drawn_range() });
    expect(
      within(ranges).getByRole("radio", { name: m.drawn_range_hour() }),
    ).toBeChecked();
    await userEvent.click(
      within(ranges).getByRole("radio", { name: m.drawn_range_week() }),
    );
    expect(onrange).toHaveBeenCalledWith("stack", 7 * 24 * 3600);
  });

  it("offers no range further back than the store keeps", () => {
    drawn({ keep: 1 });
    expect(
      screen.queryByRole("radio", { name: m.drawn_range_week() }),
    ).not.toBeInTheDocument();
  });

  it("goes back to the checks", async () => {
    const onback = vi.fn((_: string, event: MouseEvent) => {
      event.preventDefault();
    });
    drawn({ onback });
    const back = screen.getByRole("link", { name: m.drawn_back() });
    expect(back).toHaveAttribute("href", "/checks");
    await userEvent.click(back);
    expect(onback).toHaveBeenCalledWith("/checks", expect.any(MouseEvent));
  });
});

describe("a dashboard not drawn", () => {
  it("is named by its address while it has not answered", () => {
    render(Drawn, {
      named: "stack",
      dashboard: undefined,
      freshness: answered,
    });
    expect(screen.getByRole("region", { name: "stack" })).toBeVisible();
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
  });

  it("says why it could not be drawn", () => {
    render(Drawn, {
      named: "gone",
      dashboard: {
        ok: false,
        problem: { kind: "refused", message: "No dashboard is named gone." },
      },
      freshness: answered,
    });
    expect(screen.getByText("No dashboard is named gone.")).toBeVisible();
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
  });
});
