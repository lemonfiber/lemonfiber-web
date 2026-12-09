/**
 * What is new on the stack, as a suite stands it in for a running lemonfiber.
 *
 * Declared as the payloads the kinds they name carry, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { News, Newest } from "../lib/news";

/** Two releases, two requests and one problem, newest first. */
export const news: News = {
  updates: [
    { version: "0.20.0", delivers: "Music and books beside films and series." },
    { version: "0.19.0" },
  ],
  requests: [
    {
      request: "42",
      by: "Kit",
      title: "The Expanse",
      kind: "tv",
      asked: 1_765_000_000,
    },
    { request: "movies-7", by: "Sam" },
  ],
  problems: [
    {
      check: "disk-space",
      onset: 1_765_100_000,
      summary: "The media disk is nearly full.",
    },
  ],
  unread: [],
};

/** The same, as the stream names it. */
export const newest: Newest = {
  updates: ["0.20.0", "0.19.0"],
  requests: ["42", "movies-7"],
  problems: [{ check: "disk-space", onset: 1_765_100_000 }],
  unread: [],
};

/** A stack whose request service could not be read. */
export const requestsUnread: News = {
  ...news,
  requests: [],
  unread: ["requests"],
};
