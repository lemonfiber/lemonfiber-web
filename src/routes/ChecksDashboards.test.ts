import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import Checks from "./Checks.svelte";
import { gathered, unkept } from "../api/health";
import * as m from "../paraglide/messages.js";

const answered = { kind: "answered", secondsAgo: 6 } as const;

/** The dashboards panel, as drawn. */
const dashboards = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_dashboards() });

describe("the metrics dashboards on the checks", () => {
  it("lists each one with the address another device opens it at", () => {
    render(Checks, {
      diagnosis: undefined,
      metrics: { ok: true, value: gathered },
      freshness: answered,
    });
    const panel = dashboards();
    expect(within(panel).getByText("Stack")).toBeVisible();
    expect(
      within(panel).getByText(
        m.metrics_dashboard_address({
          address: "https://localhost:8443/metrics/sonarr",
        }),
      ),
    ).toBeVisible();
    expect(
      within(panel).getByRole("link", {
        name: m.metrics_dashboard_open({ title: "Sonarr" }),
      }),
    ).toHaveAttribute("href", "/metrics/sonarr");
  });

  it("opens one where this console draws it", async () => {
    const onopen = vi.fn((_: string, event: MouseEvent) => {
      event.preventDefault();
    });
    render(Checks, {
      diagnosis: undefined,
      metrics: { ok: true, value: gathered },
      freshness: answered,
      onopen,
    });
    await userEvent.click(
      within(dashboards()).getByRole("link", {
        name: m.metrics_dashboard_open({ title: "Stack" }),
      }),
    );
    expect(onopen).toHaveBeenCalledWith(
      "/metrics/stack",
      expect.any(MouseEvent),
    );
  });

  it("says why no dashboard has an address", () => {
    render(Checks, {
      diagnosis: undefined,
      metrics: { ok: true, value: unkept },
      freshness: answered,
    });
    expect(
      within(dashboards()).getByText(unkept.unaddressed ?? ""),
    ).toBeVisible();
  });

  it("draws no dashboards panel before the metrics reading answers", () => {
    render(Checks, { diagnosis: undefined, freshness: answered });
    expect(
      screen.queryByRole("region", { name: m.panel_dashboards() }),
    ).not.toBeInTheDocument();
  });
});
