/**
 * Where finding subtitles stands, as a suite stands it in for a running
 * lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { Subtitles } from "../lib/subtitled";

/** What the proof of the wiring runs against. */
const against = "a test fetch for an item a watched curator holds a file of";

/** When the wiring was last proved, and when a held-back provider may be asked. */
export const proved = 1_764_000_000;

/** A stack with no subtitle finder. */
export const unfound: Subtitles = {
  state: "unconfigured",
  languages: [],
  providers: [],
  missing: [],
  proof: {
    state: "unproven",
    against,
    why: "no subtitle finder watches a curator",
  },
  rehearsed: false,
};

/**
 * A finder held back by one provider, with two titles and one episode
 * missing a wanted language.
 */
export const degraded: Subtitles = {
  state: "degraded",
  finder: "bazarr",
  languages: ["nl", "en"],
  providers: [
    {
      name: "opensubtitlescom",
      paid: false,
      account: true,
      state: { refused: { why: "The login was not accepted." } },
      in_use: true,
    },
    {
      name: "podnapisi",
      paid: false,
      account: false,
      state: { "rate-limited": { until: proved } },
      in_use: true,
    },
    {
      name: "embeddedsubtitles",
      paid: false,
      account: false,
      state: "working",
      in_use: true,
    },
    {
      name: "addic7ed",
      paid: false,
      account: true,
      state: { unavailable: { why: "It did not answer." } },
      in_use: false,
    },
    {
      name: "napisy24",
      paid: true,
      account: true,
      state: "off",
      in_use: false,
    },
  ],
  missing: [
    { item: { which: "movies", id: 12 }, languages: ["nl"] },
    { item: { which: "tv", id: 7 }, languages: ["nl", "en"] },
    {
      item: { which: "tv", id: 7, episode: { season: 2, number: 5 } },
      languages: ["en"],
    },
  ],
  proof: { state: "working", against, checked: proved },
  rehearsed: false,
};

/** A finder whose proof could not be told, with nothing missing. */
export const untold: Subtitles = {
  ...degraded,
  state: "complete",
  providers: [],
  missing: [],
  proof: { state: "unknown", against },
};

/** What fetching every missing subtitle came to. */
export const fetchedAll: Subtitles = {
  ...degraded,
  state: "ready",
  fetched: [
    {
      item: { which: "movies", id: 12 },
      outcome: {
        state: "fetched",
        placed: [
          {
            language: "nl",
            provider: "embeddedsubtitles",
            file: "/films/Example (2020)/Example (2020).nl.srt",
          },
        ],
        unfound: [],
      },
    },
    {
      item: { which: "tv", id: 7, episode: { season: 2, number: 5 } },
      outcome: {
        state: "fetched",
        placed: [],
        unfound: [{ language: "en", why: "No provider had it." }],
      },
    },
    {
      item: { which: "tv", id: 9 },
      outcome: { state: "fetched", placed: [], unfound: [] },
    },
    {
      item: { which: "tv", id: 8 },
      outcome: { state: "unanswered", why: "The finder could not be reached." },
    },
  ],
};

/** What a rehearsed fetch would have asked for. */
export const wouldFetch: Subtitles = {
  ...degraded,
  rehearsed: true,
  fetched: [
    { item: { which: "movies", id: 12 }, outcome: { state: "rehearsed" } },
  ],
};

/** What proving the wiring came to. */
export const provedNow: Subtitles = {
  ...degraded,
  state: "ready",
  missing: [],
};
