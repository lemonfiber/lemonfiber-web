/**
 * Where library cleanup stands, the plan waiting to be confirmed, and what the
 * last apply came to, in lines a reader and a record can carry.
 *
 * A plan names every title a candidate is of, and each candidate with its
 * file, the space it holds, the rule that chose it and what the household's
 * playback says of it, naming nobody. Every figure is the one lemonfiber
 * reported; none is filled in here.
 *
 * What lemonfiber writes into a report is its own and is passed through
 * unchanged. The words around it live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { bytes, tally } from "./figures";
import { whenOf } from "./instant";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** Where cleanup stands, as `GET /api/cleanup` and each request answer it. */
export type Cleanup = ByKind["cleanup"]["data"];

/** A plan drawn and not yet applied. */
export type Plan = NonNullable<Cleanup["plan"]>;

/** One title a candidate is of, whole. */
export type Candidates = Plan["titles"][number];

/** One candidate: a file, and why it was chosen. */
export type Candidate = Candidates["candidates"][number];

/** What the last apply came to. */
export type Applied = NonNullable<Cleanup["applied"]>;

/** One file the last apply asked a curator to remove. */
export type Removed = Applied["files"][number];

/** Where cleanup stands, in a sentence. */
export function wordOfState(state: Cleanup["state"]): string {
  switch (state) {
    case "unconfigured":
      return m.cleanup_state_unconfigured();
    case "idle":
      return m.cleanup_state_idle();
    case "dry-run":
      return m.cleanup_state_rehearsed();
    case "awaiting-confirmation":
      return m.cleanup_state_awaiting();
    case "cleaning":
      return m.cleanup_state_cleaning();
    case "degraded":
      return m.cleanup_state_degraded();
    case "held":
      return m.cleanup_state_held();
    default:
      return m.cleanup_state_unrecognised();
  }
}

/** What the proof came to, and why it does not hold where it said. */
export function proofLines(proof: Cleanup["proof"]): readonly string[] {
  const when =
    proof.checked === undefined || proof.checked === null
      ? m.cleanup_proof_never()
      : whenOf(proof.checked);
  const why = proof.why === undefined || proof.why === null ? [] : [proof.why];
  switch (proof.state) {
    case "working":
      return [
        m.cleanup_proof_working({ against: proof.against, when }),
        ...why,
      ];
    case "unproven":
      return [
        m.cleanup_proof_unproven({ against: proof.against, when }),
        ...why,
      ];
    case "unknown":
      return [m.cleanup_proof_unknown({ against: proof.against }), ...why];
    default:
      return [m.cleanup_proof_other({ against: proof.against }), ...why];
  }
}

/** What each rule that chooses a candidate is, in a few words. */
const RULE_WORDS: Readonly<Partial<Record<Candidate["rule"], () => string>>> = {
  "played-and-idle": m.cleanup_rule_idle,
};

/** What chose a candidate, in a few words. */
export function wordOfRule(rule: Candidate["rule"]): string {
  return (RULE_WORDS[rule] ?? m.word_unrecognised)();
}

/** What kind of title one is, in a word or two. */
function kindWords(kind: Candidates["kind"]): string {
  switch (kind) {
    case "tv":
      return m.cleanup_kind_series();
    case "movies":
      return m.cleanup_kind_film();
    default:
      return m.cleanup_kind_other();
  }
}

/** One title, with how many of its files the plan names and what they hold. */
export function titleLine(title: Candidates): string {
  const held = title.candidates.reduce(
    (total, one) => total + one.file.size,
    0,
  );
  return m.cleanup_title({
    title: title.title,
    kind: kindWords(title.kind),
    files: tally(title.candidates.length),
    size: bytes(held),
  });
}

/** The episodes a file holds, where it holds any. */
function episodesOf(candidate: Candidate): string | undefined {
  if (candidate.episodes.length === 0) return undefined;
  return candidate.episodes
    .map((one) =>
      m.cleanup_episode({
        season: tally(one.season),
        number: tally(one.number),
      }),
    )
    .join(", ");
}

/**
 * One candidate in a line: its file, what it holds, the rule that chose it,
 * and when it was last played and how often finished, naming nobody.
 */
export function candidateLine(candidate: Candidate): string {
  const episodes = episodesOf(candidate);
  const said = {
    path: verbatim(candidate.file.path),
    size: bytes(candidate.file.size),
    rule: wordOfRule(candidate.rule),
    played: whenOf(candidate.evidence.last_played),
    finished: tally(candidate.evidence.finished),
  };
  return episodes === undefined
    ? m.cleanup_candidate(said)
    : m.cleanup_candidate_episodes({ ...said, episodes });
}

/** What the plan would give back, across how many titles, and when it was drawn. */
export function planLine(plan: Plan): string {
  return m.cleanup_plan({
    size: bytes(plan.reclaims),
    titles: tally(plan.titles.length),
    drawn: whenOf(plan.drawn),
  });
}

/** What one file the last apply asked for came to. */
export function removedLine(file: Removed): string {
  switch (file.came_to) {
    case "removed":
      return m.cleanup_file_removed({ path: verbatim(file.path) });
    case "already-gone":
      return m.cleanup_file_gone({ path: verbatim(file.path) });
    case "kept":
      return m.cleanup_file_kept({
        path: verbatim(file.path),
        why: file.why ?? m.cleanup_file_kept_unsaid(),
      });
    default:
      return m.cleanup_file_unrecognised({ path: verbatim(file.path) });
  }
}

/** When the last apply ran and what it came to, file by file. */
export function appliedLines(applied: Applied): readonly string[] {
  return [
    m.cleanup_applied({ when: whenOf(applied.at) }),
    ...applied.files.map(removedLine),
  ];
}

/**
 * What a request came to, line by line: whether it was a rehearsal, why a
 * plan was refused, where cleanup stands, the plan or that nothing matches,
 * and what the last apply came to.
 */
export function cleanedLines(report: Cleanup): readonly string[] {
  const refused =
    report.refused === undefined || report.refused === null
      ? []
      : [m.cleanup_refused({ why: report.refused })];
  const plan =
    report.plan === undefined || report.plan === null
      ? []
      : [planLine(report.plan)];
  const applied =
    report.applied === undefined || report.applied === null
      ? []
      : appliedLines(report.applied);
  return [
    ...(report.rehearsed ? [m.came_rehearsed()] : []),
    ...refused,
    wordOfState(report.state),
    ...(report.nothing_matches ? [m.cleanup_nothing_matches()] : plan),
    ...applied,
  ];
}
