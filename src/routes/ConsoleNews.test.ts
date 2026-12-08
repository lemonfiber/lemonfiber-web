import { render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { Fetching, Sending } from "@lemonfiber/sdk-ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Console from "./Console.svelte";
import { framed, saying, settle } from "./Console.testing";
import {
  enveloped,
  fresh,
  here,
  key,
  stack,
  times,
  type Asked,
} from "./served";
import { news, newest } from "../api/tidings";
import { headsOfNews, keptNoticed } from "../lib/news";
import * as m from "../paraglide/messages.js";

/** Where the overview reads every item that is new. */
const listing = "/api/news";

/** A stack whose news read lists the fixture's items. */
const answering = (sent: Asked): Sending =>
  stack(
    {
      acting: {},
      becoming: [],
      reading: {
        [listing]: { status: 200, body: enveloped("news-items", news) },
      },
    },
    sent,
  );

/** The console at one address, over a stream that names the newest of each kind. */
function opened(
  at: string,
  sending: Sending,
  fetching: Fetching = saying([framed("news", newest)]),
): void {
  globalThis.history.replaceState(undefined, "", at);
  render(Console, {
    reaching: { at: here, token: key, sending, fetching },
    onrefused: vi.fn(),
    pausing: () => Promise.resolve(),
  });
}

const menuLink = (name: RegExp): HTMLElement =>
  within(screen.getByRole("navigation")).getByRole("link", { name });

describe("what is new, marked in the menu and listed on the overview", () => {
  beforeEach(() => {
    globalThis.localStorage.clear();
  });

  it("marks the screen holding something new from the stream alone", async () => {
    globalThis.localStorage.setItem(
      "lemonfiber.news",
      JSON.stringify({ ...headsOfNews(news), requests: ["movies-7"] }),
    );
    const sent = fresh();
    opened("/settings", answering(sent));

    await waitFor(() => {
      expect(menuLink(/Requests/)).toHaveTextContent(
        m.news_tally({ count: 1 }),
      );
    });
    expect(menuLink(/Checks/)).not.toHaveTextContent(
      m.news_tally({ count: 1 }),
    );
    expect(times(sent, listing)).toBe(0);
  });

  it("takes what a browser holds the first time as seen, and marks nothing", async () => {
    opened("/settings", answering(fresh()));

    await waitFor(() => {
      expect(keptNoticed(globalThis.localStorage)).toEqual(headsOfNews(news));
    });
    expect(menuLink(/Requests/)).toHaveTextContent(m.nav_requests());
    expect(screen.queryByText(m.news_tally({ count: 1 }))).toBeNull();
  });

  it("lists the items on the overview, and takes them as seen when asked", async () => {
    globalThis.localStorage.setItem(
      "lemonfiber.news",
      JSON.stringify({ ...headsOfNews(news), requests: ["movies-7"] }),
    );
    opened("/", answering(fresh()));

    const panel = await screen.findByRole("region", { name: m.panel_news() });
    expect(
      await within(panel).findByText(
        m.news_request({ title: "The Expanse", by: "Kit" }),
      ),
    ).toBeVisible();

    await userEvent.click(
      within(panel).getByRole("button", { name: m.action_news_seen() }),
    );
    expect(await within(panel).findByText(m.news_none())).toBeVisible();
    expect(keptNoticed(globalThis.localStorage)).toEqual(headsOfNews(news));
    expect(screen.queryByText(m.news_tally({ count: 1 }))).toBeNull();
  });

  it("reads the items again when the stream names something new on the overview", async () => {
    const sent = fresh();
    const answered = answering(sent);
    let listed = (): void => undefined;
    const first = new Promise<void>((resolve) => {
      listed = resolve;
    });
    const sending: Sending = async (url, init) => {
      const answer = await answered(url, init);
      if (url.endsWith(listing)) listed();
      return answer;
    };
    const stream = saying([framed("news", newest)]);
    const fetching: Fetching = async (url, init) => {
      await first;
      await settle();
      return stream(url, init);
    };
    opened("/", sending, fetching);

    await waitFor(() => {
      expect(times(sent, listing)).toBe(2);
    });
  });

  it("says so when the items are refused this run's key, and marks nothing", async () => {
    const onrefused = vi.fn();
    globalThis.history.replaceState(undefined, "", "/");
    render(Console, {
      reaching: {
        at: here,
        token: key,
        sending: stack(
          {
            acting: {},
            becoming: [],
            reading: { [listing]: { status: 401, body: "" } },
          },
          fresh(),
        ),
        fetching: saying([]),
      },
      onrefused,
      pausing: () => Promise.resolve(),
    });

    await waitFor(() => {
      expect(onrefused).toHaveBeenCalled();
    });
    expect(keptNoticed(globalThis.localStorage)).toEqual({});
  });
});
