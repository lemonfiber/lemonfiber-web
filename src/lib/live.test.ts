import { describe, expect, it } from "vitest";
import { listedOf, nowOf, slotsOf, type Guided } from "./live";
import { kitsChannels } from "../api/channels";
import * as m from "../paraglide/messages.js";

const NOW = 1_800_000_000;
const HOUR = 3600;

/** A channel whose guide runs three hours from now, with the middle hour left out. */
const news: Guided = {
  id: "c1",
  name: "News",
  number: "1",
  guide_until: NOW + 3 * HOUR,
  programmes: [
    {
      title: "Late",
      certificate: "12",
      starts: NOW + 2 * HOUR,
      ends: NOW + 3 * HOUR,
    },
    {
      title: "Morning",
      certificate: null,
      starts: NOW - 600,
      ends: NOW + HOUR,
    },
  ],
};

describe("the channels a member may watch", () => {
  it("are every one the read listed, and none where it was not answered", () => {
    expect(listedOf(kitsChannels)).toBe(kitsChannels.channels);
    expect(listedOf({ ...kitsChannels, channels: [] })).toEqual([]);
    expect(listedOf(undefined)).toEqual([]);
  });

  it("say what is on now, rated where the read gives a rating", () => {
    expect(nowOf({ id: "c", name: "C", now: { title: "Quiz" } })).toBe(
      m.member_live_now({ title: "Quiz" }),
    );
    expect(
      nowOf({ id: "c", name: "C", now: { title: "Film", certificate: "15" } }),
    ).toBe(m.member_live_now_rated({ title: "Film", certificate: "15" }));
    expect(nowOf({ id: "c", name: "C", now: null })).toBe(
      m.member_live_nothing_now(),
    );
  });
});

describe("a channel's guide", () => {
  it("shows its programmes in the order they start, each one left out as a gap", () => {
    expect(slotsOf(news, NOW)).toEqual([
      {
        at: "airing",
        starts: NOW - 600,
        ends: NOW + HOUR,
        title: "Morning",
        certificate: undefined,
      },
      { at: "gap", starts: NOW + HOUR, ends: NOW + 2 * HOUR },
      {
        at: "airing",
        starts: NOW + 2 * HOUR,
        ends: NOW + 3 * HOUR,
        title: "Late",
        certificate: "12",
      },
    ]);
  });

  it("shows the programme on now as a gap where the read left it out", () => {
    const slots = slotsOf(
      { ...news, programmes: news.programmes.slice(0, 1) },
      NOW,
    );
    expect(slots.map((slot) => slot.at)).toEqual(["gap", "airing"]);
    expect(slots[0]).toEqual({ at: "gap", starts: NOW, ends: NOW + 2 * HOUR });
  });

  it("shows a gap up to where the guide ends, and nothing past it", () => {
    const slots = slotsOf(
      {
        ...news,
        guide_until: NOW + 2 * HOUR,
        programmes: [
          ...news.programmes,
          { title: "Past", starts: NOW + 4 * HOUR, ends: NOW + 5 * HOUR },
        ],
      },
      NOW,
    );
    expect(slots.at(-1)).toEqual({
      at: "gap",
      starts: NOW + HOUR,
      ends: NOW + 2 * HOUR,
    });
    expect(slots.some((slot) => slot.ends > NOW + 2 * HOUR)).toBe(false);
  });

  it("is one gap where every programme was left out, and nothing where the guide holds none", () => {
    expect(slotsOf({ ...news, programmes: [] }, NOW)).toEqual([
      { at: "gap", starts: NOW, ends: NOW + 3 * HOUR },
    ]);
    expect(
      slotsOf({ ...news, programmes: [], guide_until: null }, NOW),
    ).toEqual([]);
  });

  it("draws what the read gave where it says nothing of where the guide ends", () => {
    const unbounded: Guided = {
      id: news.id,
      name: news.name,
      programmes: news.programmes,
    };
    expect(slotsOf(unbounded, NOW).map((slot) => slot.at)).toEqual([
      "airing",
      "gap",
      "airing",
    ]);
  });
});
