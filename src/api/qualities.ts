/**
 * What the quality choice is answered with, as a suite stands it in for a
 * running lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { CuratorSync, Musical, Tuned, Upgraded } from "../lib/tuned";

/** The file the quality choice is written into. */
export const recyclarr = "/srv/lemonfiber/config/recyclarr/recyclarr.yml";

/** The choice in force, over a config somebody has edited by hand. */
export const inForce: Tuned = {
  rehearsed: false,
  choices: [
    {
      means: "Good-looking video that does not fill the disk.",
      needs_transcoding_here: false,
      preset: "balanced",
      resolution: "1080p, x264 or x265",
      scope: "everything",
      size_per_hour: "2 GB",
      transcoding: "Plays directly on most screens.",
    },
    {
      means: "The best picture there is, at a cost in disk and playback.",
      needs_transcoding_here: true,
      preset: "maximum",
      resolution: "2160p remux",
      scope: "movies",
      size_per_hour: "30 GB",
      transcoding: "Most screens need it transcoded.",
    },
  ],
  customised: true,
  disposition: "shown",
  music: {
    format: "lossless",
    means: "Every detail the recording has.",
    note: "Some players cannot play it.",
    scope: "music",
    size_per_hour: "300 MB",
    targets: "FLAC",
  },
  offered: {
    formats: ["lossy", "lossless"],
    media_types: ["tv", "movies", "music"],
    presets: ["balanced", "maximum"],
  },
};

/** What putting the recorded preset back over the edits came to. */
export const reapplied: Tuned = {
  ...inForce,
  customised: true,
  disposition: "reapplied",
  overwritten: {
    diff: "- min_score: 10\n+ min_score: 0",
    path: recyclarr,
  },
};

/** What fetching the library again would cost, with nothing fetched. */
export const costed: Upgraded = {
  rehearsed: false,
  confirmed: false,
  media: [
    {
      media_type: "tv",
      preset: "balanced",
      total: { bytes: 1_649_267_441_664 },
    },
    {
      media_type: "movies",
      preset: "maximum",
      total: { unknown: "Radarr would not say how long its films run." },
    },
  ],
};

/** What fetching the library again started. */
export const fetched: Upgraded = {
  rehearsed: false,
  confirmed: true,
  media: [
    {
      media_type: "tv",
      outcome: { state: "started" },
      preset: "balanced",
      total: { bytes: 1_649_267_441_664 },
    },
    {
      media_type: "movies",
      outcome: { state: "failed", detail: "Radarr did not answer." },
      preset: "maximum",
      total: { bytes: 2_199_023_255_552 },
    },
  ],
};

/** What putting the recorded preset back would replace, with nothing replaced. */
export const wouldReapply: Tuned = {
  ...reapplied,
  rehearsed: true,
  disposition: "would-reapply",
};

/** What choosing a preset for movies would come to, with nothing recorded. */
export const wouldChoose: Tuned = {
  ...inForce,
  rehearsed: true,
  disposition: "rehearsed",
  changes:
    "Movies are fetched at high quality from now on. Nothing already in the library changes.",
};

/** A choice held back, because this machine would have to transcode it in software. */
export const heldBack: Tuned = {
  ...wouldChoose,
  disposition: "held",
};

/** A curator the sync serves that has drifted from the choice. */
export const drifted: CuratorSync = {
  curator: "sonarr",
  media_type: "tv",
  state: "drift",
  differences: ["x265 (HD) is scored 0 where the choice gives it -10000."],
  diff: {
    formats_created: ["HDR10+ Boost"],
    formats_removed: [],
    profiles_created: [],
    scores_changed: [
      { format: "x265 (HD)", profile: "HD-1080p", from: 0, to: -10000 },
      { format: "HDR10+ Boost", profile: "HD-1080p", to: 100 },
    ],
    limits_changed: [
      { limit: "minimum", profile: "HD-1080p", from: 10, to: 0 },
    ],
  },
  proof: { against: "sonarr", state: "unproven" },
};

/** A curator the sync serves that already holds the choice. */
export const holding: CuratorSync = {
  curator: "radarr",
  media_type: "movies",
  state: "in-sync",
  differences: [],
  diff: {
    formats_created: [],
    formats_removed: [],
    profiles_created: [],
    scores_changed: [],
  },
  proof: { against: "radarr", state: "working", checked: 1_790_000_000 },
};

/** The choice in force, with where the sync stands with each curator it serves. */
export const curated: Tuned = { ...inForce, sync: [drifted, holding] };

/** What holding each curator to the choice would change, with nothing written. */
export const wouldSync: Tuned = {
  ...curated,
  rehearsed: true,
  disposition: "would-sync",
  sync: [{ ...drifted, applied: { outcome: "rehearsed" } }, holding],
};

/** Each curator held to the choice, written where it had drifted. */
export const synced: Tuned = {
  ...curated,
  disposition: "synced",
  sync: [
    { ...drifted, state: "waiting", applied: { outcome: "written" } },
    { ...holding, applied: { outcome: "unchanged" } },
  ],
};

/** Choosing lossless for music, read first and nothing recorded. */
export const wouldChooseMusic: Musical = {
  changes: "Music is fetched as FLAC from now on.",
  choice: {
    format: "lossless",
    means: "Every detail the recording has.",
    note: "Some players cannot play it.",
    scope: "music",
    size_per_hour: "300 MB",
    targets: "FLAC",
  },
  disposition: "rehearsed",
  rehearsed: true,
};

/** Lossless chosen for music, recorded and taken by the music service. */
export const choseMusic: Musical = {
  ...wouldChooseMusic,
  disposition: "recorded",
  outcome: { state: "started" },
  rehearsed: false,
};
