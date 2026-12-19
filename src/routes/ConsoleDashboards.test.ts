import { render, screen, waitFor, within } from "@testing-library/svelte";
import type { Fetching, Sending } from "@lemonfiber/sdk-ts";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Console from "./Console.svelte";
import { enveloped, fresh, here, key, stack } from "./served";
import { drawnStack, gathered } from "../api/health";
import * as m from "../paraglide/messages.js";

/** The stream is never opened in these, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

/**
 * The console, at a path, with the stack dashboard answered once `held` lets
 * it go, and the metrics answered unless `unread`.
 */
function opened(
  path: string,
  { held, unread }: { held?: Promise<void>; unread?: boolean } = {},
): string[] {
  globalThis.history.replaceState(undefined, "", path);
  const asked: string[] = [];
  const answering = stack(
    {
      acting: {},
      becoming: [],
      reading: {
        "/api/metrics/dashboards/": {
          status: 200,
          body: enveloped("metrics-dashboard", drawnStack),
        },
        ...(unread === true
          ? {}
          : {
              "/api/metrics": {
                status: 200,
                body: enveloped("metrics", gathered),
              },
            }),
      },
    },
    fresh(),
  );
  const sending: Sending = async (url, init) => {
    const at = url.replace(here, "");
    asked.push(at);
    if (at.startsWith("/api/metrics/dashboards/")) await held;
    return answering(url, init);
  };
  render(Console, {
    reaching: { at: here, token: key, sending, fetching: silent },
    onrefused: vi.fn(),
    pausing: () => Promise.resolve(),
  });
  return asked;
}

/** Whether a dashboard was asked for at `path`. */
const askedFor = (asked: readonly string[], path: string): boolean =>
  asked.some((url) => url.startsWith(path));

describe("a metrics dashboard, from the console", () => {
  it("is drawn where its address names it", async () => {
    const asked = opened("/metrics/stack");
    expect(
      await screen.findByRole("region", { name: "Up" }),
    ).toBeInTheDocument();
    expect(askedFor(asked, "/api/metrics/dashboards/stack")).toBe(true);
  });

  it("opens from the checks, and goes back to them", async () => {
    opened("/checks");
    const panel = await screen.findByRole("region", {
      name: m.panel_dashboards(),
    });
    await userEvent.click(
      await within(panel).findByRole("link", {
        name: m.metrics_dashboard_open({ title: "Stack" }),
      }),
    );
    expect(globalThis.location.pathname).toBe("/metrics/stack");
    expect(
      await screen.findByRole("region", { name: "Up" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: m.drawn_back() }));
    expect(globalThis.location.pathname).toBe("/checks");
    expect(
      await screen.findByRole("region", { name: m.panel_dashboards() }),
    ).toBeInTheDocument();
  });

  it("is drawn again over the range taken", async () => {
    const asked = opened("/metrics/stack");
    const ranges = await screen.findByRole("radiogroup", {
      name: m.drawn_range(),
    });
    await userEvent.click(
      within(ranges).getByRole("radio", { name: m.drawn_range_day() }),
    );
    await waitFor(() => {
      expect(
        asked.some(
          (url) =>
            url.startsWith("/api/metrics/dashboards/stack") &&
            url.includes("range=86400"),
        ),
      ).toBe(true);
    });
  });

  it("offers every range where the metrics reading did not answer", async () => {
    opened("/metrics/stack", { unread: true });
    const ranges = await screen.findByRole("radiogroup", {
      name: m.drawn_range(),
    });
    expect(
      within(ranges).getByRole("radio", { name: m.drawn_range_month() }),
    ).toBeInTheDocument();
  });

  it("puts away a dashboard that answers after the reader left it", async () => {
    let answer!: () => void;
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    opened("/metrics/stack", { held });
    await userEvent.click(
      await screen.findByRole("link", { name: m.drawn_back() }),
    );
    expect(globalThis.location.pathname).toBe("/checks");
    answer();
    expect(
      await screen.findByRole("region", { name: m.panel_dashboards() }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Up" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    "..%2F",
    "..%2Fapi%2Fsettings",
    "%2F",
    "%5C",
    "%3F",
    "%23",
    "%E0%A4%A",
    "Stack",
  ])(
    "is refused as naming none at /metrics/%s, before anything is asked",
    async (segment) => {
      const asked = opened(`/metrics/${segment}`);
      expect(await screen.findByText(m.drawn_no_such())).toBeVisible();
      expect(askedFor(asked, "/api/metrics")).toBe(false);
    },
  );

  it("follows the back button off a dashboard", async () => {
    opened("/metrics/stack");
    await screen.findByRole("region", { name: "Up" });
    globalThis.history.replaceState(undefined, "", "/checks");
    globalThis.dispatchEvent(new PopStateEvent("popstate"));
    expect(
      await screen.findByRole("region", { name: m.panel_dashboards() }),
    ).toBeInTheDocument();
    globalThis.history.replaceState(undefined, "", "/");
  });
});
