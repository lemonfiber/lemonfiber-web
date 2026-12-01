/**
 * The live TV a household member watches: the channels they may watch, the
 * guide to them, and where one plays from. Written against the generated
 * contract, as a suite stands each in for a running lemonfiber.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Channels, Guide } from "../lib/live";
import { PASS } from "../lib/played";

/** The moment the guide is drawn from, in seconds since the Unix epoch. */
export const ON_AIR = 1_800_000_000;

/** An hour, in seconds. */
const HOUR = 3600;

/** Where a channel's transcoded playlist plays from, built rather than written. */
export const playlistOf = (pass: string): string =>
  [
    "https:",
    "",
    "watch.house.example",
    `videos/c1/master.m3u8?${PASS}=${pass}`,
  ].join("/");

export const kitsChannels: Channels = {
  id: "kit-on-the-server",
  member: "Kit",
  rehearsed: false,
  channels: [
    {
      id: "c1",
      name: "News",
      number: "1",
      now: { title: "Morning", certificate: null, ends: ON_AIR + HOUR },
    },
    { id: "c2", name: "Nature", number: null, now: null },
  ],
};

export const kitsGuide: Guide = {
  id: "kit-on-the-server",
  member: "Kit",
  rehearsed: false,
  channels: [
    {
      id: "c1",
      name: "News",
      number: "1",
      guide_until: ON_AIR + 3 * HOUR,
      programmes: [
        {
          title: "Morning",
          certificate: null,
          starts: ON_AIR - 600,
          ends: ON_AIR + HOUR,
        },
        {
          title: "Late",
          certificate: "12",
          starts: ON_AIR + 2 * HOUR,
          ends: ON_AIR + 3 * HOUR,
        },
      ],
    },
    {
      id: "c2",
      name: "Nature",
      number: null,
      guide_until: null,
      programmes: [],
    },
  ],
};

/** News opened for Kit's browser, its pass lapsing in five minutes. */
export const kitsNews: ByKind["tuned"]["data"] = {
  channel: "c1",
  member: "Kit",
  rehearsed: false,
  stream: "live-c1-kit",
  transcoded: playlistOf("a-pass-for-kit"),
  lapses: ON_AIR + 300,
  unlocated: null,
};

/** News's pass renewed: the same live stream, played on where it was first answered. */
export const kitsNewsRenewed: ByKind["tuned"]["data"] = {
  channel: "c1",
  member: "Kit",
  rehearsed: false,
  stream: "live-c1-kit",
  lapses: ON_AIR + 600,
};
