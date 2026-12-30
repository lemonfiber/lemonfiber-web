import type { Unlisted } from "@lemonfiber/sdk-ts/contract";
import { describe, expect, it } from "vitest";
import { linesOf } from "./came";
import {
  musicLines,
  qualityLines,
  syncLines,
  titleOfTuning,
  upgradeLines,
  type CuratorSync,
  type Musical,
  type Tuned,
  type Upgraded,
} from "./tuned";
import {
  choseMusic,
  costed,
  curated,
  drifted,
  fetched,
  holding,
  inForce,
  reapplied,
  recyclarr,
  synced,
  wouldChooseMusic,
  wouldSync,
} from "../api/qualities";
import * as m from "../paraglide/messages.js";

describe("what putting the recorded quality back came to", () => {
  it("says it is in force again, and lists what it replaced", () => {
    expect(qualityLines(reapplied)).toStrictEqual([
      m.came_quality_reapplied(),
      m.came_quality_overwritten({ path: recyclarr }),
      "- min_score: 10\n+ min_score: 0",
    ]);
  });

  it("says nothing of a file where nothing was replaced", () => {
    const clean: Tuned = { ...reapplied, overwritten: null };
    expect(qualityLines(clean)).toStrictEqual([m.came_quality_reapplied()]);
    expect(qualityLines(inForce)).toStrictEqual([m.came_quality_shown()]);
  });

  it.each([
    ["would-reapply", m.came_quality_would_reapply()],
    ["recorded", m.came_quality_recorded()],
    ["held", m.came_quality_held()],
    ["rehearsed", m.came_rehearsed()],
  ] as const)("says what %s means", (disposition, said) => {
    expect(qualityLines({ ...inForce, disposition })).toStrictEqual([said]);
  });

  // A disposition a newer lemonfiber adds is said to be one, rather than
  // dropped.
  it("says so of a disposition wider than this build's contract", () => {
    const wider = {
      ...inForce,
      disposition: "elsewhere",
    } as unknown as Tuned;
    expect(qualityLines(wider)).toStrictEqual([m.came_quality_other()]);
  });

  it("is what a record of one lists", () => {
    expect(linesOf({ kind: "quality", report: reapplied })).toStrictEqual(
      qualityLines(reapplied),
    );
  });
});

describe("what fetching the library again costs, or started", () => {
  it("states what each kind of media would be fetched at, and that nothing was", () => {
    expect(upgradeLines(costed)).toStrictEqual([
      m.came_upgrade_cost({ kind: "tv", preset: "balanced", size: "1.5 TiB" }),
      m.came_upgrade_cost_unknown({
        kind: "movies",
        preset: "maximum",
        why: "Radarr would not say how long its films run.",
      }),
      m.came_upgrade_unconfirmed(),
    ]);
  });

  it("says what each search came to, in the service's words where it failed", () => {
    expect(upgradeLines(fetched)).toStrictEqual([
      m.came_upgrade_started({ kind: "tv", preset: "balanced" }),
      m.came_upgrade_failed({
        kind: "movies",
        detail: "Radarr did not answer.",
      }),
    ]);
  });

  it("says a search that did not start did not", () => {
    const unstarted: Upgraded = {
      rehearsed: false,
      confirmed: true,
      media: [
        {
          media_type: "tv",
          outcome: { state: "not-started" },
          preset: "balanced",
          total: { bytes: 0 },
        },
      ],
    };
    expect(upgradeLines(unstarted)).toStrictEqual([
      m.came_upgrade_not_started({ kind: "tv" }),
    ]);
  });

  it("says so of an outcome wider than this build's contract", () => {
    const wider = {
      confirmed: true,
      media: [
        {
          media_type: "tv",
          outcome: { state: "elsewhere" },
          preset: "balanced",
          total: { bytes: 0 },
        },
      ],
    } as unknown as Upgraded;
    expect(upgradeLines(wider)).toStrictEqual([
      m.came_upgrade_other({ kind: "tv" }),
    ]);
  });

  it("is what a record of one lists", () => {
    expect(linesOf({ kind: "upgrade", report: costed })).toStrictEqual(
      upgradeLines(costed),
    );
  });
});

/** What the drifted curator would be changed by, line by line. */
const driftedChanges = [
  m.came_sync_formats_created({ formats: "HDR10+ Boost" }),
  m.came_sync_score({
    format: "x265 (HD)",
    profile: "HD-1080p",
    from: "0",
    to: "-10000",
  }),
  m.came_sync_score_new({
    format: "HDR10+ Boost",
    profile: "HD-1080p",
    to: "100",
  }),
  m.came_sync_limit({
    limit: m.sync_limit_minimum(),
    profile: "HD-1080p",
    from: "10",
    to: "0",
  }),
];

/** The heading line of one curator, in the state given. */
const curatorLine = (one: CuratorSync, state: string): string =>
  m.came_sync_curator({ curator: one.curator, kind: one.media_type, state });

describe("what holding the curators to the choice would change, or changed", () => {
  it("names each curator, where it stands, how it differs and what it would change", () => {
    expect(qualityLines(wouldSync)).toStrictEqual([
      m.came_quality_would_sync(),
      curatorLine(drifted, m.sync_state_drift()),
      ...drifted.differences,
      ...driftedChanges,
      curatorLine(holding, m.sync_state_in_sync()),
      m.came_sync_no_change(),
    ]);
  });

  it("says what writing each came to", () => {
    expect(qualityLines(synced)).toStrictEqual([
      m.came_quality_synced(),
      curatorLine(drifted, m.sync_state_waiting()),
      ...drifted.differences,
      ...driftedChanges,
      m.came_sync_written(),
      curatorLine(holding, m.sync_state_in_sync()),
      m.came_sync_no_change(),
      m.came_sync_unchanged(),
    ]);
  });

  it("names a curator standing, and a write coming, to words this page has no word for, beside how it differs", () => {
    const wider = {
      ...holding,
      state: "paused",
      applied: { outcome: "deferred" },
    } as unknown as CuratorSync;
    expect(syncLines([wider])).toStrictEqual([
      curatorLine(holding, m.word_unrecognised()),
      ...holding.differences,
      m.came_sync_no_change(),
      m.said_unrecognised(),
    ]);
  });

  it("says an edit by hand stood, and a refusal in lemonfiber's words", () => {
    const kept = {
      ...holding,
      applied: { outcome: "kept", path: recyclarr },
    } as const;
    const why = "sonarr refused the profile.";
    const refused = {
      ...holding,
      applied: { outcome: "refused", why },
    } as const;
    expect(syncLines([kept]).at(-1)).toBe(
      m.came_sync_kept({ path: recyclarr }),
    );
    expect(syncLines([refused]).at(-1)).toBe(m.came_sync_refused({ why }));
  });

  it("names the formats it would remove, and a cutoff by its word", () => {
    const pruning: CuratorSync = {
      ...holding,
      diff: {
        formats_created: [],
        formats_removed: ["Old Format", "Other"],
        profiles_created: ["Remux-2160p"],
        scores_changed: [],
        limits_changed: [
          { limit: "cutoff", profile: "Remux-2160p", from: 0, to: 500 },
        ],
      },
    };
    expect(syncLines([pruning]).slice(1)).toStrictEqual([
      m.came_sync_profiles_created({ profiles: "Remux-2160p" }),
      m.came_sync_limit({
        limit: m.sync_limit_cutoff(),
        profile: "Remux-2160p",
        from: "0",
        to: "500",
      }),
      m.came_sync_formats_removed({ formats: "Old Format, Other" }),
    ]);
  });

  it("says a limit the stack names in a word this page has no word for as such", () => {
    const widened: CuratorSync = {
      ...holding,
      diff: {
        formats_created: [],
        formats_removed: [],
        profiles_created: [],
        scores_changed: [],
        limits_changed: [
          {
            limit: "ceiling" as Unlisted,
            profile: "Remux-2160p",
            from: 0,
            to: 500,
          },
        ],
      },
    };
    expect(syncLines([widened]).slice(1)).toStrictEqual([
      m.came_sync_limit({
        limit: m.word_unrecognised(),
        profile: "Remux-2160p",
        from: "0",
        to: "500",
      }),
    ]);
  });

  it.each([
    ["unconfigured", m.sync_state_unconfigured()],
    ["previewed", m.sync_state_previewed()],
    ["failed", m.sync_state_failed()],
    ["unreached", m.sync_state_unreached()],
    ["conflict", m.sync_state_conflict()],
    ["source-unavailable", m.sync_state_source_unavailable()],
  ] as const)("says a curator stands %s in its own words", (state, said) => {
    expect(syncLines([{ ...holding, state }])[0]).toBe(
      curatorLine(holding, said),
    );
  });

  it("says there is no curator to bring to the choice", () => {
    expect(qualityLines({ ...wouldSync, sync: [] })).toStrictEqual([
      m.came_quality_would_sync(),
      m.came_sync_no_curator(),
    ]);
    expect(qualityLines({ ...inForce, disposition: "synced" })).toStrictEqual([
      m.came_quality_synced(),
      m.came_sync_no_curator(),
    ]);
  });

  it("draws no curator under an answer that is not about the sync", () => {
    expect(qualityLines(curated)).toStrictEqual([m.came_quality_shown()]);
  });

  it("heads its record as bringing the curators to the choice", () => {
    expect(titleOfTuning("quality-sync")).toBe(m.doing_sync_title());
  });
});

describe("what choosing a format for music came to", () => {
  const said = [
    m.quality_music({ format: "lossless" }),
    "Every detail the recording has.",
    m.quality_music_facts({ targets: "FLAC", size: "300 MB" }),
    "Music is fetched as FLAC from now on.",
  ];

  it("says what the format would mean, with nothing applied", () => {
    expect(musicLines(wouldChooseMusic)).toStrictEqual([
      m.came_rehearsed(),
      ...said,
    ]);
    expect(linesOf({ kind: "music", report: wouldChooseMusic })).toStrictEqual(
      musicLines(wouldChooseMusic),
    );
  });

  it("says what became of applying it to the music service", () => {
    expect(musicLines(choseMusic)).toStrictEqual([
      m.came_quality_recorded(),
      ...said,
      m.came_music_applied(),
    ]);
    expect(
      musicLines({ ...choseMusic, outcome: { state: "not-started" } }).at(-1),
    ).toBe(m.came_music_not_started());
    expect(
      musicLines({
        ...choseMusic,
        outcome: { state: "failed", detail: "Lidarr refused it." },
      }).at(-1),
    ).toBe(m.came_music_failed({ detail: "Lidarr refused it." }));
    expect(
      musicLines({
        ...choseMusic,
        outcome: { state: "elsewhere" } as unknown as NonNullable<
          Musical["outcome"]
        >,
      }).at(-1),
    ).toBe(m.came_music_other());
  });
});
