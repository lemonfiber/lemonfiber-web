import { render, screen, within } from "@testing-library/svelte";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Checks from "./Checks.svelte";
import Settings from "./Settings.svelte";
import {
  automated,
  blind,
  booted,
  passed,
  gathered,
  healing,
  notified,
  unautomated,
  unkept,
  watched,
} from "../api/health";
import { automationsReadout } from "../lib/automations";
import { bootReadout } from "../lib/boot";
import type { Freshness } from "../lib/freshness";
import { healingReadout } from "../lib/healing";
import { metricsReadout } from "../lib/metrics";
import { notifiedReadout } from "../lib/notifying";
import { watcherReadout } from "../lib/watcher";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

const region = (name: string): HTMLElement =>
  screen.getByRole("region", { name });

describe("the machine's health, on the checks screen", () => {
  it("is not drawn until it answers", () => {
    render(Checks, { diagnosis: undefined, freshness: answered });
    for (const name of [
      m.panel_boot(),
      m.panel_watcher(),
      m.panel_queue(),
      m.panel_automations(),
      m.panel_metrics(),
    ]) {
      expect(screen.queryByRole("region", { name })).toBeNull();
    }
  });

  it("lists each automation the stack runs with its proof, and says so where it runs none", () => {
    const { unmount } = render(Checks, {
      diagnosis: undefined,
      freshness: answered,
      automations: { ok: true, value: automated },
    });
    const listed = within(region(m.panel_automations())).getByRole("list", {
      name: m.automations_said(),
    });
    expect(
      within(listed)
        .getAllByRole("heading")
        .map((one) => one.textContent),
    ).toStrictEqual(["ntfy", "recyclarr"]);
    for (const entry of automationsReadout(automated).entries) {
      for (const line of entry.lines) {
        expect(within(listed).getByText(line)).toBeVisible();
      }
    }
    unmount();

    render(Checks, {
      diagnosis: undefined,
      freshness: answered,
      automations: { ok: true, value: unautomated },
    });
    expect(
      within(region(m.panel_automations())).getByText(m.automations_none()),
    ).toBeVisible();
  });

  it("lists each service the metrics pipeline gathers from, and says a store that keeps nothing is no all-clear", () => {
    const { unmount } = render(Checks, {
      diagnosis: undefined,
      freshness: answered,
      metrics: { ok: true, value: gathered },
    });
    const listed = within(region(m.panel_metrics())).getByRole("list", {
      name: m.metrics_said(),
    });
    expect(
      within(listed)
        .getAllByRole("heading")
        .map((one) => one.textContent),
    ).toStrictEqual(["sonarr", "radarr", "bazarr"]);
    for (const entry of metricsReadout(gathered).entries) {
      for (const line of entry.lines) {
        expect(within(listed).getByText(line)).toBeVisible();
      }
    }
    unmount();

    render(Checks, {
      diagnosis: undefined,
      freshness: answered,
      metrics: { ok: true, value: unkept },
    });
    expect(
      within(region(m.panel_metrics())).getByText(
        m.metrics_unconfigured_store(),
      ),
    ).toBeVisible();
  });

  it("says when the machine started, what watches it and what heals stuck downloads", () => {
    render(Checks, {
      diagnosis: undefined,
      freshness: answered,
      boot: { ok: true, value: booted },
      watcher: { ok: true, value: watched },
      healing: { ok: true, value: healing },
    });
    for (const line of bootReadout(booted).lines) {
      expect(within(region(m.panel_boot())).getByText(line)).toBeVisible();
    }
    const monitors = within(region(m.panel_watcher())).getByRole("list", {
      name: m.watcher_said(),
    });
    expect(
      within(monitors)
        .getAllByRole("heading")
        .map((one) => one.textContent),
    ).toStrictEqual(watcherReadout(watched).entries.map((one) => one.head));
    for (const line of healingReadout(healing).lines) {
      expect(within(region(m.panel_queue())).getByText(line)).toBeVisible();
    }
  });

  it("says beside the check after a start each step that did not come through, with its command", () => {
    const step = "The proxy's routes";
    const why = "the proxy did not answer";
    const verified = {
      ...passed,
      unsettled: [
        {
          step,
          why,
          remedy: { action: "Start the stack", detail: "lemonfiber up" },
        },
      ],
    };
    render(Checks, {
      diagnosis: undefined,
      freshness: answered,
      boot: { ok: true, value: { ...booted, verified } },
    });
    const panel = within(region(m.panel_boot()));
    expect(panel.getByText(m.boot_passed_unsettled())).toBeVisible();
    expect(panel.getByText(m.left_step({ step, why }))).toBeVisible();
    expect(
      panel.getByRole("figure", { name: "Start the stack" }),
    ).toHaveTextContent("lemonfiber up");
  });

  it("says a watcher that does not answer is no all-clear, and why a reading could not be read", () => {
    render(Checks, {
      diagnosis: undefined,
      freshness: answered,
      watcher: { ok: true, value: blind },
      boot: { ok: false, problem: { kind: "refused", message: "No." } },
    });
    const [said] = watcherReadout(blind).lines.slice(-1);
    expect(
      within(region(m.panel_watcher())).getByText(said ?? ""),
    ).toBeVisible();
    expect(within(region(m.panel_boot())).getByText("No.")).toBeVisible();
    expect(
      within(region(m.panel_watcher())).queryByRole("list", {
        name: m.watcher_said(),
      }),
    ).toBeNull();
  });

  it("follows an unhealthy download to its trace, and offers nothing to follow where nothing answers it", async () => {
    const onfollow = vi.fn();
    const { unmount } = render(Checks, {
      diagnosis: undefined,
      freshness: answered,
      healing: { ok: true, value: healing },
      onfollow,
    });
    await userEvent.click(
      within(region(m.panel_queue())).getByRole("button", {
        name: m.action_stuck_follow({ title: "Arrival" }),
      }),
    );
    expect(onfollow).toHaveBeenCalledWith({
      term: "Arrival",
      season: undefined,
    });
    unmount();

    render(Checks, {
      diagnosis: undefined,
      freshness: answered,
      healing: { ok: true, value: healing },
    });
    expect(within(region(m.panel_queue())).queryByRole("button")).toBeNull();
  });
});

describe("where alerts go, on the settings screen", () => {
  it("is not drawn until it answers", () => {
    render(Settings, { quality: undefined, freshness: answered });
    expect(screen.queryByRole("region", { name: m.panel_notify() })).toBeNull();
  });

  it("says where delivery stands and each way alerts go", () => {
    render(Settings, {
      quality: undefined,
      freshness: answered,
      notify: { ok: true, value: notified },
    });
    const told = notifiedReadout(notified);
    for (const line of told.lines) {
      expect(within(region(m.panel_notify())).getByText(line)).toBeVisible();
    }
    const ways = within(region(m.panel_notify())).getByRole("list", {
      name: m.notify_said(),
    });
    expect(
      within(ways)
        .getAllByRole("heading")
        .map((one) => one.textContent),
    ).toStrictEqual(told.entries.map((one) => one.head));
  });
});
