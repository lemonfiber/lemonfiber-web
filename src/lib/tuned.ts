/**
 * What the quality choice came to, in lines a record can carry, and what its
 * record is headed by.
 *
 * Putting the recorded preset back over a config edited by hand answers with
 * the choice in force and, where it replaced something, the file and the lines
 * that went. Fetching the library again answers, unconfirmed, with what each
 * kind of media would be fetched at and what fetching it all again takes, and,
 * confirmed, with whether the search for each started. Holding each curator
 * to the choice answers, curator by curator, where the sync stands with it,
 * what it would change or changed and what became of writing it.
 *
 * What lemonfiber writes into a report, such as a preset's name, a size or a
 * service's reason, is its own and is passed through unchanged. The words
 * around them live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { bytes } from "./figures";
import { listed } from "./listed";
import type { Tuning } from "./requested";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** The choice in force, or what putting it back came to. */
export type Tuned = ByKind["quality"]["data"];

/** What choosing a format for music came to. */
export type Musical = ByKind["music"]["data"];

/** What fetching the library again would cost, or what it started. */
export type Upgraded = ByKind["upgrade"]["data"];

/** What became of the choice, as the report names it. */
type Disposition = Tuned["disposition"];

/** One kind of media, and what fetching it again costs or came to. */
type Upgrading = Upgraded["media"][number];

/** Where a quality sync stands with one curator, and what it would change. */
export type CuratorSync = NonNullable<Tuned["sync"]>[number];

/** What became of the choice, in one line. */
function dispositionWords(disposition: Disposition): string {
  switch (disposition) {
    case "reapplied":
      return m.came_quality_reapplied();
    case "would-reapply":
      return m.came_quality_would_reapply();
    case "synced":
      return m.came_quality_synced();
    case "would-sync":
      return m.came_quality_would_sync();
    case "recorded":
      return m.came_quality_recorded();
    case "held":
      return m.came_quality_held();
    case "rehearsed":
      return m.came_rehearsed();
    case "shown":
      return m.came_quality_shown();
    default:
      return m.came_quality_other();
  }
}

/** Where a quality sync stands with one curator, in a few words. */
function syncStateWords(state: CuratorSync["state"]): string {
  switch (state) {
    case "unconfigured":
      return m.sync_state_unconfigured();
    case "in-sync":
      return m.sync_state_in_sync();
    case "drift":
      return m.sync_state_drift();
    case "previewed":
      return m.sync_state_previewed();
    case "waiting":
      return m.sync_state_waiting();
    case "failed":
      return m.sync_state_failed();
    case "unreached":
      return m.sync_state_unreached();
    case "conflict":
      return m.sync_state_conflict();
    case "source-unavailable":
      return m.sync_state_source_unavailable();
    default:
      return m.word_unrecognised();
  }
}

/** A quality profile's limit, in a word. */
function limitWord(
  limit: NonNullable<CuratorSync["diff"]["limits_changed"]>[number]["limit"],
): string {
  switch (limit) {
    case "minimum":
      return m.sync_limit_minimum();
    case "cutoff":
      return m.sync_limit_cutoff();
    default:
      return m.word_unrecognised();
  }
}

/** What reconciling one curator to the choice creates, changes and removes. */
function diffLines(diff: CuratorSync["diff"]): readonly string[] {
  const lines: string[] = [];
  if (diff.formats_created.length > 0) {
    lines.push(
      m.came_sync_formats_created({ formats: listed(diff.formats_created) }),
    );
  }
  if (diff.profiles_created.length > 0) {
    lines.push(
      m.came_sync_profiles_created({ profiles: listed(diff.profiles_created) }),
    );
  }
  for (const { format, profile, from, to } of diff.scores_changed) {
    lines.push(
      from === undefined || from === null
        ? m.came_sync_score_new({ format, profile, to: String(to) })
        : m.came_sync_score({
            format,
            profile,
            from: String(from),
            to: String(to),
          }),
    );
  }
  for (const { limit, profile, from, to } of diff.limits_changed ?? []) {
    lines.push(
      m.came_sync_limit({
        limit: limitWord(limit),
        profile,
        from: String(from),
        to: String(to),
      }),
    );
  }
  if (diff.formats_removed.length > 0) {
    lines.push(
      m.came_sync_formats_removed({ formats: listed(diff.formats_removed) }),
    );
  }
  return lines.length === 0 ? [m.came_sync_no_change()] : lines;
}

/** What writing one curator's changes came to, where it was asked. */
function appliedLines(applied: CuratorSync["applied"]): readonly string[] {
  if (applied === undefined || applied === null) return [];
  switch (applied.outcome) {
    case "written":
      return [m.came_sync_written()];
    case "unchanged":
      return [m.came_sync_unchanged()];
    case "kept":
      return [m.came_sync_kept({ path: verbatim(applied.path) })];
    case "refused":
      return [m.came_sync_refused({ why: applied.why })];
    case "rehearsed":
      return [];
    default:
      return [m.said_unrecognised()];
  }
}

/**
 * Where a quality sync stands with each curator, what it would change or
 * changed, and what became of writing it, curator by curator.
 */
export function syncLines(sync: readonly CuratorSync[]): readonly string[] {
  if (sync.length === 0) return [m.came_sync_no_curator()];
  return sync.flatMap((one) => [
    m.came_sync_curator({
      curator: one.curator,
      kind: one.media_type,
      state: syncStateWords(one.state),
    }),
    ...one.differences,
    ...diffLines(one.diff),
    ...appliedLines(one.applied),
  ]);
}

/** Whether a report answers holding the curators to the choice. */
const answersSync = (disposition: Disposition): boolean =>
  disposition === "synced" || disposition === "would-sync";

/** What putting the recorded preset back came to, line by line. */
export function qualityLines(report: Tuned): readonly string[] {
  const lines = [dispositionWords(report.disposition)];
  if (answersSync(report.disposition)) {
    lines.push(...syncLines(report.sync ?? []));
  }
  const { overwritten } = report;
  if (overwritten !== undefined && overwritten !== null) {
    lines.push(
      m.came_quality_overwritten({ path: verbatim(overwritten.path) }),
      overwritten.diff,
    );
  }
  return lines;
}

/** What fetching one kind of media again would cost, or why that is not known. */
function costWords(media: Upgrading): string {
  const { total, media_type: kind, preset } = media;
  if ("bytes" in total) {
    return m.came_upgrade_cost({ kind, preset, size: bytes(total.bytes) });
  }
  return "unknown" in total
    ? m.came_upgrade_cost_unknown({ kind, preset, why: total.unknown })
    : m.came_upgrade_cost_other({ kind, preset });
}

/** What became of fetching one kind of media again, where it was asked. */
function outcomeWords(media: Upgrading): string {
  const { outcome, media_type: kind } = media;
  if (outcome === undefined || outcome === null) return costWords(media);
  switch (outcome.state) {
    case "started":
      return m.came_upgrade_started({ kind, preset: media.preset });
    case "not-started":
      return m.came_upgrade_not_started({ kind });
    case "failed":
      return m.came_upgrade_failed({ kind, detail: outcome.detail });
    default:
      return m.came_upgrade_other({ kind });
  }
}

/** What fetching the library again would cost, or what it started. */
export function upgradeLines(report: Upgraded): readonly string[] {
  const lines = report.media.map(outcomeWords);
  if (!report.confirmed) lines.push(m.came_upgrade_unconfirmed());
  return lines;
}

/** What a record of a change to the quality is headed by. */
export function titleOfTuning(doing: Tuning): string {
  switch (doing) {
    case "quality-set":
      return m.doing_quality_set_title();
    case "quality-reapply":
      return m.doing_reapply_title();
    case "quality-upgrade":
      return m.doing_upgrade_title();
    case "quality-sync":
      return m.doing_sync_title();
  }
}

/** What applying a music format to the music service came to. */
function appliedWords(outcome: NonNullable<Musical["outcome"]>): string {
  switch (outcome.state) {
    case "started":
      return m.came_music_applied();
    case "not-started":
      return m.came_music_not_started();
    case "failed":
      return m.came_music_failed({ detail: outcome.detail });
    default:
      return m.came_music_other();
  }
}

/**
 * What choosing a format for music came to: what became of the choice, the
 * format with what it means and costs, what it changes, and what became of
 * applying it to the music service where it was applied.
 */
export function musicLines(report: Musical): readonly string[] {
  const { choice, outcome } = report;
  const lines = [
    dispositionWords(report.disposition),
    m.quality_music({ format: choice.format }),
    choice.means,
    m.quality_music_facts({
      targets: choice.targets,
      size: choice.size_per_hour,
    }),
    report.changes,
  ];
  if (outcome !== undefined && outcome !== null)
    lines.push(appliedWords(outcome));
  return lines;
}

/** What a change to the quality came to, by what was changed. */
export type Retuned =
  | { readonly kind: "quality"; readonly report: Tuned }
  | { readonly kind: "music"; readonly report: Musical }
  | { readonly kind: "upgrade"; readonly report: Upgraded };

/** What a change to the quality came to, line by line. */
export function retunedLines(retuned: Retuned): readonly string[] {
  switch (retuned.kind) {
    case "quality":
      return qualityLines(retuned.report);
    case "music":
      return musicLines(retuned.report);
    case "upgrade":
      return upgradeLines(retuned.report);
  }
}
