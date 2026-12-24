/**
 * What is new since this browser last looked: updates, requests and problems.
 *
 * The stack lists each kind newest first by an order it keeps itself, and keeps
 * no record of what anyone has seen. What this browser saw of each kind is kept
 * here alone, as the identifiers listed when it last looked, so another browser,
 * or this one with its storage cleared, starts again with nothing marked.
 *
 * Whatever is listed ahead of the first identifier seen before is new. A kind
 * this browser never saw marks nothing: what it holds the first time is taken
 * as seen. A kind the stack could not read marks nothing and leaves what was
 * seen of it as it was, because its empty list says nothing about what is there.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Unlisted } from "@lemonfiber/sdk-ts/contract";
import type { Keeping } from "./keeping";
import type { Place } from "./places";
import * as m from "../paraglide/messages.js";

/** Every item of each kind, newest first, as the news read answers. */
export type News = ByKind["news-items"]["data"];

/** The newest few identifiers of each kind, as the stream says them. */
export type Newest = ByKind["news"]["data"];

/**
 * One of the three kinds of thing marked as new. A kind the stack names that
 * this page has no word for is marked nowhere.
 */
export type NewsKind = Exclude<News["unread"][number], Unlisted>;

/** The three kinds, in the order the overview lists them. */
export const NEWS_KINDS: readonly NewsKind[] = [
  "problems",
  "requests",
  "updates",
];

/** The identifiers of each kind that could be read, newest first. */
export type Heads = Readonly<Partial<Record<NewsKind, readonly string[]>>>;

/** The identifiers of each kind this browser saw when it last looked. */
export type Noticed = Readonly<Partial<Record<NewsKind, readonly string[]>>>;

/** How much of one kind is new. */
export interface Fresh {
  /** How many are listed ahead of everything seen before. */
  readonly count: number;
  /** Whether nothing seen before is listed, so more may be new than are listed. */
  readonly beyond: boolean;
}

/** Where this browser keeps what it saw. */
const KEPT_AT = "lemonfiber.news";

/** The place each kind is looked into. */
const PLACE_OF: Readonly<Record<NewsKind, Place>> = {
  problems: "checks",
  requests: "requests",
  updates: "settings",
};

/** A problem's identifier: the check, and when it went wrong. */
function problemMark(check: string, onset: number): string {
  return `${check}@${String(onset)}`;
}

/** Only the kinds the stack could read. */
function readable(
  all: Readonly<Record<NewsKind, readonly string[]>>,
  unread: readonly News["unread"][number][],
): Heads {
  const heads: Partial<Record<NewsKind, readonly string[]>> = {};
  for (const kind of NEWS_KINDS) {
    if (!unread.includes(kind)) heads[kind] = all[kind];
  }
  return heads;
}

/** The identifiers the news read lists. */
export function headsOfNews(news: News): Heads {
  return readable(
    {
      updates: news.updates.map((one) => one.version),
      requests: news.requests.map((one) => one.request),
      problems: news.problems.map((one) => problemMark(one.check, one.onset)),
    },
    news.unread,
  );
}

/** The identifiers the stream names. */
export function headsOfNewest(newest: Newest): Heads {
  return readable(
    {
      updates: newest.updates,
      requests: newest.requests,
      problems: newest.problems.map((one) => problemMark(one.check, one.onset)),
    },
    newest.unread,
  );
}

/** How much of what is listed now is new against what was seen. */
export function freshOf(
  seen: readonly string[] | undefined,
  now: readonly string[],
): Fresh {
  if (seen === undefined) return { count: 0, beyond: false };
  const first = now.findIndex((mark) => seen.includes(mark));
  return first === -1
    ? { count: now.length, beyond: true }
    : { count: first, beyond: false };
}

/** The items of each kind listed ahead of everything seen before. */
export interface FreshNews {
  readonly problems: News["problems"];
  readonly requests: News["requests"];
  readonly updates: News["updates"];
}

/** What of everything listed is new against what was seen. */
export function freshNews(news: News, noticed: Noticed): FreshNews {
  const heads = headsOfNews(news);
  const count = (kind: NewsKind): number => {
    const now = heads[kind];
    return now === undefined ? 0 : freshOf(noticed[kind], now).count;
  };
  return {
    problems: news.problems.slice(0, count("problems")),
    requests: news.requests.slice(0, count("requests")),
    updates: news.updates.slice(0, count("updates")),
  };
}

/** What one request is called, and who asked for it. */
export function requestLine(one: News["requests"][number]): string {
  return one.title === undefined || one.title === null
    ? m.news_request_unnamed({ request: one.request, by: one.by })
    : m.news_request({ title: one.title, by: one.by });
}

/** The lines one release is listed with: its version, and what it delivers. */
export function updateLines(one: News["updates"][number]): readonly string[] {
  return one.delivers === undefined || one.delivers === null
    ? [m.news_update({ version: one.version })]
    : [m.news_update({ version: one.version }), one.delivers];
}

/** What was seen, with every kind never seen before taken as seen now. */
export function metWith(noticed: Noticed, heads: Heads): Noticed {
  const met: Partial<Record<NewsKind, readonly string[]>> = { ...noticed };
  for (const kind of NEWS_KINDS) {
    const now = heads[kind];
    if (met[kind] === undefined && now !== undefined) met[kind] = now;
  }
  return met;
}

/** What was seen, with every kind read now taken as seen now. */
export function seenWith(noticed: Noticed, heads: Heads): Noticed {
  return { ...noticed, ...heads };
}

/** What the menu says beside each place holding something new. */
export function talliesOf(
  noticed: Noticed,
  heads: Heads,
): Partial<Record<Place, string>> {
  const tallies: Partial<Record<Place, string>> = {};
  for (const kind of NEWS_KINDS) {
    const now = heads[kind];
    if (now === undefined) continue;
    const fresh = freshOf(noticed[kind], now);
    if (fresh.count === 0) continue;
    tallies[PLACE_OF[kind]] = fresh.beyond
      ? m.news_tally_beyond({ count: fresh.count })
      : m.news_tally({ count: fresh.count });
  }
  return tallies;
}

/** Whether what storage held is a record of what was seen. */
function isNoticed(held: unknown): held is Noticed {
  return (
    typeof held === "object" &&
    held !== null &&
    !Array.isArray(held) &&
    Object.entries(held).every(
      ([kind, marks]) =>
        (NEWS_KINDS as readonly string[]).includes(kind) &&
        Array.isArray(marks) &&
        marks.every((mark) => typeof mark === "string"),
    )
  );
}

/** What this browser kept of what it saw, or nothing where it kept nothing it can read. */
export function keptNoticed(keeping: Keeping | undefined): Noticed {
  try {
    const held = keeping?.getItem(KEPT_AT);
    if (held === null || held === undefined) return {};
    const read: unknown = JSON.parse(held);
    return isNoticed(read) ? read : {};
  } catch {
    return {};
  }
}

/** Keep what this browser saw, where it keeps anything. */
export function keepNoticed(
  keeping: Keeping | undefined,
  noticed: Noticed,
): void {
  try {
    keeping?.setItem(KEPT_AT, JSON.stringify(noticed));
  } catch {
    return;
  }
}
