import type { Unlisted } from "@lemonfiber/sdk-ts/contract";
import { describe, expect, it } from "vitest";
import { keptIn, refusing } from "./keeping.testing";
import {
  freshOf,
  headsOfNews,
  headsOfNewest,
  keepNoticed,
  keptNoticed,
  metWith,
  seenWith,
  requestLine,
  talliesOf,
  updateLines,
} from "./news";
import { news, newest, requestsUnread } from "../api/tidings";
import * as m from "../paraglide/messages.js";

describe("what is new since this browser last looked", () => {
  it("names each item by its version, its reference, or its check and onset", () => {
    expect(headsOfNews(news)).toEqual({
      updates: ["0.20.0", "0.19.0"],
      requests: ["42", "movies-7"],
      problems: ["disk-space@1765100000"],
    });
    expect(headsOfNewest(newest)).toEqual(headsOfNews(news));
  });

  it("leaves out a kind the stack could not read", () => {
    expect(headsOfNews(requestsUnread)).not.toHaveProperty("requests");
    expect(
      headsOfNewest({ ...newest, unread: ["updates", "problems"] }),
    ).toEqual({ requests: ["42", "movies-7"] });
  });

  it("marks nothing for a kind it has no word for, and reads every other kind", () => {
    expect(
      headsOfNews({ ...news, unread: ["recordings" as Unlisted] }),
    ).toEqual(headsOfNews(news));
  });

  it("is whatever is listed ahead of the first one seen before", () => {
    expect(freshOf(["42"], ["50", "48", "42", "40"])).toEqual({
      count: 2,
      beyond: false,
    });
    expect(freshOf(["42"], ["42"])).toEqual({ count: 0, beyond: false });
  });

  it("is everything listed, and maybe more, where nothing seen is listed", () => {
    expect(freshOf(["1"], ["3", "2"])).toEqual({ count: 2, beyond: true });
    expect(freshOf([], ["3"])).toEqual({ count: 1, beyond: true });
  });

  it("is nothing for a kind this browser never saw", () => {
    expect(freshOf(undefined, ["3", "2"])).toEqual({
      count: 0,
      beyond: false,
    });
  });

  it("takes a kind seen for the first time as seen, and leaves the rest", () => {
    const met = metWith({ requests: ["40"] }, headsOfNews(news));
    expect(met).toEqual({
      requests: ["40"],
      updates: ["0.20.0", "0.19.0"],
      problems: ["disk-space@1765100000"],
    });
    expect(metWith({}, headsOfNews(requestsUnread))).not.toHaveProperty(
      "requests",
    );
  });

  it("takes every kind read as seen when asked, and leaves an unread one as it was", () => {
    expect(seenWith({ requests: ["40"] }, headsOfNews(requestsUnread))).toEqual(
      {
        requests: ["40"],
        updates: ["0.20.0", "0.19.0"],
        problems: ["disk-space@1765100000"],
      },
    );
  });

  it("marks the screen holding each kind, with how many", () => {
    expect(
      talliesOf(
        { requests: ["movies-7"], updates: ["0.20.0"], problems: ["old@1"] },
        headsOfNewest(newest),
      ),
    ).toEqual({
      requests: m.news_tally({ count: 1 }),
      checks: m.news_tally_beyond({ count: 1 }),
    });
    expect(talliesOf({}, headsOfNewest(newest))).toEqual({});
    expect(
      talliesOf(
        { requests: [] },
        headsOfNewest({ ...newest, unread: ["requests"] }),
      ),
    ).toEqual({});
  });

  it("is kept in this browser alone, and read back", () => {
    const keeping = keptIn();
    keepNoticed(keeping, { requests: ["42"] });
    expect(keeping.held["lemonfiber.news"]).toBe('{"requests":["42"]}');
    expect(keptNoticed(keeping)).toEqual({ requests: ["42"] });
    expect(keptNoticed(keptIn())).toEqual({});
  });

  it("reads nothing it cannot stand behind", () => {
    for (const held of [
      "not json",
      "[]",
      "null",
      '"here"',
      '{"requests":"42"}',
      '{"requests":[42]}',
      '{"films":["42"]}',
    ]) {
      expect(keptNoticed(keptIn({ "lemonfiber.news": held }))).toEqual({});
    }
  });

  it("keeps and reads nothing in a browser that keeps nothing", () => {
    expect(keptNoticed(undefined)).toEqual({});
    expect(keptNoticed(refusing)).toEqual({});
    expect(() => {
      keepNoticed(refusing, {});
    }).not.toThrow();
    expect(() => {
      keepNoticed(undefined, {});
    }).not.toThrow();
  });

  it("names a request by its title, or by its reference where none is known", () => {
    expect(requestLine({ request: "42", by: "Kit", title: "Dune" })).toBe(
      m.news_request({ title: "Dune", by: "Kit" }),
    );
    for (const one of [
      { request: "42", by: "Kit" },
      { request: "42", by: "Kit", title: null },
    ]) {
      expect(requestLine(one)).toBe(
        m.news_request_unnamed({ request: "42", by: "Kit" }),
      );
    }
  });

  it("lists a release by its version, and what it delivers where that is said", () => {
    expect(updateLines({ version: "0.20.0", delivers: "Music." })).toEqual([
      m.news_update({ version: "0.20.0" }),
      "Music.",
    ]);
    for (const one of [
      { version: "0.20.0" },
      { version: "0.20.0", delivers: null },
    ]) {
      expect(updateLines(one)).toEqual([m.news_update({ version: "0.20.0" })]);
    }
  });
});
