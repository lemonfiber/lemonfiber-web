import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { unreachable, type Reading } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import Dashboard from "./Dashboard.svelte";
import { controls } from "./fixture";
import { news, requestsUnread } from "../api/tidings";
import type { Freshness } from "../lib/freshness";
import { whenOf } from "../lib/instant";
import { headsOfNews, type News, type Noticed } from "../lib/news";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

/** Everything listed now, as seen. */
const allSeen: Noticed = headsOfNews(news);

/** The overview, with what is new read against what this browser saw. */
function reading(
  told: Reading<News> | undefined,
  noticed: Noticed = {},
  onseen: (seen: News) => void = vi.fn(),
): void {
  render(Dashboard, {
    stack: undefined,
    programs: undefined,
    moment: undefined,
    flow: "opening",
    read: answered,
    live: { kind: "never" },
    controls,
    news: told === undefined ? undefined : { told, noticed, onseen },
  });
}

const panel = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_news() });

describe("what is new, on the overview", () => {
  it("is not drawn until it answers", () => {
    reading(undefined);
    expect(screen.queryByRole("region", { name: m.panel_news() })).toBeNull();
  });

  it("lists what came ahead of what was seen, under each kind", () => {
    reading(
      { ok: true, value: news },
      { problems: [], requests: ["movies-7"], updates: ["0.19.0"] },
    );
    const problems = within(panel()).getByRole("list", {
      name: m.news_kind_problems(),
    });
    expect(problems).toHaveTextContent("The media disk is nearly full.");
    expect(problems).toHaveTextContent(
      m.news_problem_since({ when: whenOf(1_765_100_000) }),
    );
    const requests = within(panel()).getByRole("list", {
      name: m.news_kind_requests(),
    });
    expect(within(requests).getAllByRole("listitem")).toHaveLength(1);
    expect(requests).toHaveTextContent(
      m.news_request({ title: "The Expanse", by: "Kit" }),
    );
    const updates = within(panel()).getByRole("list", {
      name: m.news_kind_updates(),
    });
    expect(updates).toHaveTextContent(m.news_update({ version: "0.20.0" }));
    expect(updates).toHaveTextContent(
      "Music and books beside films and series.",
    );
    expect(updates).not.toHaveTextContent("0.19.0");
  });

  it("names a request by its reference where no title is known", () => {
    reading({ ok: true, value: news }, { ...allSeen, requests: [] });
    expect(
      within(panel()).getByRole("list", { name: m.news_kind_requests() }),
    ).toHaveTextContent(
      m.news_request_unnamed({ request: "movies-7", by: "Sam" }),
    );
  });

  it("takes everything as seen when asked", async () => {
    const onseen = vi.fn();
    reading({ ok: true, value: news }, { requests: [] }, onseen);
    await userEvent.click(
      within(panel()).getByRole("button", { name: m.action_news_seen() }),
    );
    expect(onseen).toHaveBeenCalledExactlyOnceWith(news);
  });

  it("says nothing is new, and offers nothing to press", () => {
    reading({ ok: true, value: news }, allSeen);
    expect(panel()).toHaveTextContent(m.news_none());
    expect(within(panel()).queryByRole("button")).toBeNull();
  });

  it("says a kind could not be read, rather than nothing new of it", () => {
    reading({ ok: true, value: requestsUnread }, allSeen);
    expect(panel()).toHaveTextContent(m.news_unread_requests());
  });

  it("says a kind it could not read that this page has no word for as such, beside the ones it has", () => {
    const wider = {
      ...requestsUnread,
      unread: [...requestsUnread.unread, "alerts"],
    } as unknown as News;
    reading({ ok: true, value: wider }, allSeen);
    expect(panel()).toHaveTextContent(m.news_unread_requests());
    expect(panel()).toHaveTextContent(m.said_unrecognised());
  });

  it("says why it could not be read", () => {
    const problem = unreachable();
    reading({ ok: false, problem });
    expect(panel()).toHaveTextContent(problem.message);
  });
});
