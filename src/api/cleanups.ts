/**
 * Where library cleanup stands, a plan waiting for a yes, and what applying
 * one came to, as a suite stands them in for a running lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { Cleanup, Plan } from "../lib/cleaned";

/** The proof, held against real data an hour before these were read. */
const proved: Cleanup["proof"] = {
  state: "working",
  against: "Jellyfin, Jellyseerr, Sonarr and Radarr",
  checked: 1_765_000_000,
};

/** A plan of two titles: two episodes of a series, and a film. */
export const drawn: Plan = {
  id: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
  drawn: 1_765_003_600,
  reclaims: 6_442_450_944,
  titles: [
    {
      curator: "sonarr",
      kind: "tv",
      id: 12,
      title: "The Long Way Round",
      candidates: [
        {
          episodes: [{ season: 1, number: 1 }],
          file: {
            id: 301,
            path: "/media/tv/The Long Way Round/S01E01.mkv",
            size: 1_073_741_824,
          },
          rule: "played-and-idle",
          evidence: { last_played: 1_734_000_000, finished: 2 },
        },
        {
          episodes: [{ season: 1, number: 2 }],
          file: {
            id: 302,
            path: "/media/tv/The Long Way Round/S01E02.mkv",
            size: 1_073_741_824,
          },
          rule: "played-and-idle",
          evidence: { last_played: 1_734_086_400, finished: 1 },
        },
      ],
    },
    {
      curator: "radarr",
      kind: "movies",
      id: 7,
      title: "Sintel",
      candidates: [
        {
          episodes: [],
          file: {
            id: 88,
            path: "/media/movies/Sintel (2010)/Sintel.mkv",
            size: 4_294_967_296,
          },
          rule: "played-and-idle",
          evidence: { last_played: 1_730_000_000, finished: 3 },
        },
      ],
    },
  ],
};

/** A plan drawn and waiting for the operator to read and confirm it. */
export const awaiting: Cleanup = {
  state: "awaiting-confirmation",
  proof: proved,
  idle_days: 90,
  nothing_matches: false,
  rehearsed: false,
  plan: drawn,
};

/** The same plan, drawn while the operator holds cleanup. */
export const held: Cleanup = { ...awaiting, state: "held" };

/** A plan drawn that matched nothing. */
export const nothing: Cleanup = {
  state: "idle",
  proof: proved,
  idle_days: 90,
  nothing_matches: true,
  rehearsed: false,
};

/** Cleanup where no media server reports what is played. */
export const unconfigured: Cleanup = {
  state: "unconfigured",
  proof: { state: "unknown", against: "no media server" },
  idle_days: 90,
  nothing_matches: false,
  rehearsed: false,
};

/** Why the curator kept a file it was asked to remove. */
export const busy = "Sonarr answered 503: it is busy importing.";

/** What applying the plan came to: one removed, one kept, one already gone. */
export const applied: Cleanup = {
  state: "idle",
  proof: proved,
  idle_days: 90,
  nothing_matches: false,
  rehearsed: false,
  applied: {
    plan: drawn.id,
    at: 1_765_007_200,
    files: [
      {
        curator: "radarr",
        title: "Sintel",
        path: "/media/movies/Sintel (2010)/Sintel.mkv",
        came_to: "removed",
      },
      {
        curator: "sonarr",
        title: "The Long Way Round",
        path: "/media/tv/The Long Way Round/S01E01.mkv",
        came_to: "kept",
        why: busy,
      },
      {
        curator: "sonarr",
        title: "The Long Way Round",
        path: "/media/tv/The Long Way Round/S01E02.mkv",
        came_to: "already-gone",
      },
    ],
  },
};

/** The plan read before the library changed, refused at apply, with the plan as it now stands. */
export const changed: Cleanup = {
  ...awaiting,
  refused: "The plan no longer matches what the library holds.",
  plan: {
    ...drawn,
    id: "1b4f0e9851971998e732078544c96b36c3d01cedf7caa332359d6f1d83567014",
    titles: drawn.titles.slice(1),
    reclaims: 4_294_967_296,
  },
};
