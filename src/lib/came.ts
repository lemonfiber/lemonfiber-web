/**
 * What an action came to, as lemonfiber reported it, in lines a record can carry.
 *
 * A job that finished is redeemed for the envelope the equivalent command
 * renders, and that envelope is the outcome: what ran, what it left running,
 * and what it could not do. A record that said only "finished" would be asking
 * the operator to go and look for what the reply had already told them.
 *
 * A start, stop, switch, restart or fetch answers with what Compose ran and
 * what the services ended up doing; wiring the programs to each other, and
 * keeping the operator's own edits, answer with every connection attempted and
 * how each turned out. The checks answer with a run of them; a repair, read in
 * `./repaired`, with what it would do, or what it did; putting a repair back
 * with what went back and what did not. A backup, a restore and a support bundle are read in `./kept`,
 * the quality choice and fetching the library again in `./tuned`, a
 * setting changed in `./configured`, an account offered or the household as
 * an act on it left it in `./invited`, pairing material and replacing the
 * certificate phones pin in `./paired`, how the
 * line is shared in `./shared`, pausing or resuming every download in
 * `./paused`, moving onto this build's pins in
 * `./updated`, where one item is, a walk through and a guard in
 * `./traced`, what this machine keeps running, what lemonfiber keeps and
 * taking it off the machine in `./removed`, letting a download go in
 * `./letting`, taking back the room that costs nothing in `./reclaimed`,
 * library cleanup in `./cleaned`,
 * choosing which service fills a capability in `./substituted`, and acting on
 * a setup already here in `./moved`, and fetching subtitles or proving their
 * wiring in `./subtitled`.
 * Anything else arrives as an outcome nobody here reads, which is said rather
 * than drawn as nothing. What a record hands to somebody is also offered as a
 * code, in `codesOf`.
 *
 * The sentences lemonfiber writes into a report are its own and are passed
 * through unchanged. The words around them live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { fallenLines } from "./fallen";
import { keptLines, type Kept } from "./kept";
import { retunedLines, type Retuned } from "./tuned";
import { configLines, type Configured } from "./configured";
import {
  certificateLines,
  pairingLines,
  type Paired,
  type Repinned,
} from "./paired";
import { lineLines, type Shared } from "./shared";
import { pausingLines, type Paused } from "./paused";
import {
  guardLines,
  traceLines,
  walkthroughLines,
  type Guarded,
  type Traced,
  type Walked,
} from "./traced";
import { updateLines, type Updated } from "./updated";
import { ranLines, type Ran } from "./ran";
import {
  hostingLines,
  storedLines,
  uninstallLines,
  type Hosted,
  type Stored,
  type Uninstalled,
} from "./removed";
import { lettingLines, type Let, type Reckoned } from "./letting";
import { reclaimedLines } from "./reclaimed";
import { cleanedLines, type Cleanup } from "./cleaned";
import { substitutedLines, type Substituted } from "./substituted";
import { movedLines, type Moved } from "./moved";
import { handoffCodes, handoffLines, type Handoff } from "./handoff";
import { undoLines, type Undone } from "./undone";
import { resetLines, type Reset } from "./reverted";
import { repairLines, type Repaired } from "./repaired";
import { departureLines, type Departure } from "./departed";
import { pluggedLines, type Plugs } from "./plugged";
import { behindLines, ownGuardLines, strayLines } from "./bringing";
import type { Inventory } from "./credentials";
import { revokedLines } from "./revoked";
import { valuedLines, type Values } from "./values";
import { unvettedLines } from "./unvetted";
import { heldLines } from "./waiting";
import { wiringLines } from "./wired";
import { firstStartLines, unstoppedLines } from "./claimed";
import { subtitlesLines, type Subtitles } from "./subtitled";
import { NONE_CALLED, type Called } from "./whose";

export type { Undone } from "./undone";
export type { Offered, Repaired } from "./repaired";
import {
  householdLines,
  invitationLines,
  type Housed,
  type Invited,
} from "./invited";
import type { Coded } from "./qr";
import { gradingOf } from "./verdict";
import { isFailedRun } from "./failed";
import { againLines } from "./again";
import { lossLines } from "./losing";
import { listed } from "./listed";
import { posixNote, quoted } from "./machine";
import { verbatim } from "./terms";
import { given } from "./readout";
import * as m from "../paraglide/messages.js";

/** What a start, stop, switch, restart or fetch came to. */
export type Lifecycle = ByKind["lifecycle"]["data"];

/** What wiring the programs to each other came to. */
export type Seeded = ByKind["seed"]["data"];

/** What a run of the checks found. */
export type Checked = ByKind["doctor"]["data"];

/** What one piece of finished work came to, as far as this page reads it. */
export type Came =
  | { readonly kind: "lifecycle"; readonly report: Lifecycle }
  | { readonly kind: "seed"; readonly report: Seeded }
  | { readonly kind: "doctor"; readonly report: Checked }
  | { readonly kind: "repair"; readonly report: Repaired }
  | { readonly kind: "undo"; readonly report: Undone }
  | { readonly kind: "reset"; readonly report: Reset }
  | Kept
  | Retuned
  | { readonly kind: "config"; readonly report: Configured }
  | { readonly kind: "invitation"; readonly report: Invited }
  | { readonly kind: "removal"; readonly report: Departure }
  | { readonly kind: "handoff"; readonly report: Handoff }
  | { readonly kind: "household"; readonly report: Housed }
  | { readonly kind: "pairing"; readonly report: Paired }
  | { readonly kind: "certificate"; readonly report: Repinned }
  | { readonly kind: "bandwidth"; readonly report: Shared }
  | { readonly kind: "pausing"; readonly report: Paused }
  | { readonly kind: "update"; readonly report: Updated }
  | { readonly kind: "plugins"; readonly report: Plugs }
  | { readonly kind: "credentials"; readonly report: Inventory }
  | { readonly kind: "settings"; readonly report: Values }
  | { readonly kind: "trace"; readonly report: Traced }
  | { readonly kind: "walkthrough"; readonly report: Walked }
  | { readonly kind: "watch"; readonly report: Guarded }
  | { readonly kind: "hosting"; readonly report: Hosted }
  | { readonly kind: "stored"; readonly report: Stored }
  | { readonly kind: "uninstall"; readonly report: Uninstalled }
  | { readonly kind: "stop-seeding"; readonly report: Let }
  | { readonly kind: "space"; readonly report: Reckoned }
  | { readonly kind: "cleanup"; readonly report: Cleanup }
  | { readonly kind: "substitution"; readonly report: Substituted }
  | { readonly kind: "ran"; readonly report: Ran }
  | { readonly kind: "subtitles"; readonly report: Subtitles }
  | Moved
  | { readonly kind: "unread" };

/** A service still doing what the action asked of it. */
const STILL_STARTING = new Set<string>(["starting"]);

/** A service doing what it is for. */
const UP = new Set<string>(["running", "healthy", "host-managed"]);

/** What a start, stop, switch, restart or fetch left behind, line by line. */
function lifecycleLines(report: Lifecycle): readonly string[] {
  const lines: string[] = [];
  if (report.rehearsed) lines.push(m.came_rehearsed());
  if (report.held !== undefined && report.held !== null) {
    lines.push(report.held);
  }
  const failed = isFailedRun(report);
  if (given(report.status) && report.status !== 0) {
    lines.push(m.came_exit({ status: String(report.status) }));
  } else if (failed) {
    lines.push(m.came_cut_off());
  }
  if (report.condition !== undefined && report.condition !== null) {
    lines.push(conditionWord(report.condition));
  }
  lines.push(...switchedLines(report, failed));
  if (given(report.narrowed)) lines.push(report.narrowed);
  lines.push(...againLines(report.created_again, report.rehearsed));

  const fallen = new Set((report.down ?? []).map((one) => one.service));
  const others = report.services.filter((one) => !fallen.has(one.id));
  lines.push(...fallenLines(report.down));
  const down = others
    .filter((one) => !UP.has(one.state) && !STILL_STARTING.has(one.state))
    .map((one) => one.name);
  if (down.length > 0) lines.push(m.came_not_up({ names: listed(down) }));
  const starting = others
    .filter((one) => STILL_STARTING.has(one.state))
    .map((one) => one.name);
  if (starting.length > 0) {
    lines.push(m.came_still_starting({ names: listed(starting) }));
  }
  lines.push(
    ...heldLines(report.waiting ?? []),
    ...firstStartLines(report),
    ...behindLines(report.moves),
    ...strayLines(report),
  );
  if (report.compose_said !== undefined && report.compose_said !== null) {
    lines.push(verbatim(report.compose_said));
  }

  for (const conflict of report.port_conflicts ?? []) {
    lines.push(
      m.came_port_held({
        port: String(conflict.port),
        holder: conflict.held_by,
        wanter: conflict.wanted_by,
      }),
    );
  }
  lines.push(...shapedLines(report));
  for (const edit of report.stack_edits) {
    lines.push(m.came_edited({ path: verbatim(edit.path) }));
  }
  lines.push(...unvettedLines(report.unvetted), ...ranLinesOf(report));
  return lines;
}

/** What could not be readied for the services, or was held back, each in the stack's own words. */
function shapedLines(report: Lifecycle): readonly string[] {
  return [
    report.secured,
    report.forwarding,
    report.fencing,
    ...(report.unfenced ?? []),
    ...(report.unegressed ?? []),
    report.rendering,
    ...(report.unrendered ?? []),
  ].filter((line) => line !== undefined && line !== null);
}

/** What one word of how the services stand says. */
function conditionWord(condition: NonNullable<Lifecycle["condition"]>): string {
  switch (condition) {
    case "active":
      return m.came_condition_active();
    case "partial":
      return m.came_condition_partial();
    case "degraded":
      return m.came_condition_degraded();
    case "inactive":
      return m.came_condition_inactive();
    default:
      return m.came_condition_unknown();
  }
}

/** One command, each word quoted where a shell would split or read it, so a copy of it runs the same. */
function typed(command: readonly string[]): string {
  return verbatim(command.map(quoted).join(" "));
}

/**
 * Each command an act ran or would run, in the order they go: a switch that
 * stops anything has one that stops it before the one that starts the rest.
 */
function ranLinesOf(report: Lifecycle): readonly string[] {
  if (report.command.length === 0) return [];
  const command = typed(report.command);
  const stopping = report.switched?.stop_command ?? [];
  const ran = report.rehearsed
    ? m.came_command_would({ command })
    : m.came_command({ command });
  return [
    ...(stopping.length > 0
      ? [
          m.came_command_stops({ command: typed(stopping) }),
          m.came_command_starts({ command }),
        ]
      : [ran]),
    ...posixNote([...stopping, ...report.command]),
  ];
}

/** What narrowing to the forms chosen moved. */
type Switched = NonNullable<Lifecycle["switched"]>;

/**
 * Whether a switch that failed had got past stopping what it left out: it had
 * nothing to stop, or the report tells of its start.
 */
function hasStopped(report: Lifecycle, { stopped }: Switched): boolean {
  return (
    stopped.length === 0 ||
    firstStartLines(report).length > 0 ||
    (report.outside_fence ?? []).length > 0
  );
}

/**
 * What narrowing to the forms chosen started, stopped and left alone. A switch
 * stops first and starts only once that went through, so one that failed says
 * which of the two did, or that lemonfiber did not say.
 */
function switchedLines(report: Lifecycle, failed: boolean): readonly string[] {
  const switched = report.switched ?? undefined;
  if (switched === undefined) return [];
  const stopped = !failed || hasStopped(report, switched);
  const lines: string[] = [];
  if (failed) {
    lines.push(stopped ? m.came_switch_unstarted() : m.came_switch_unsaid());
  }
  if (switched.started.length > 0) {
    const names = listed(switched.started);
    lines.push(
      failed ? m.came_was_to_start({ names }) : m.came_started({ names }),
    );
  }
  if (switched.stopped.length > 0) {
    const names = listed(switched.stopped);
    lines.push(
      stopped ? m.came_stopped({ names }) : m.came_was_to_stop({ names }),
    );
  }
  if (switched.kept.length > 0) {
    lines.push(m.came_kept({ names: listed(switched.kept) }));
  }
  return lines;
}

/** What a wiring pass did, line by line. */
function seedLines(report: Seeded): readonly string[] {
  const lines: string[] = [];
  if (report.rehearsed) lines.push(m.came_rehearsed());
  if (report.assessment === "unassessable") {
    lines.push(m.came_unassessable());
  } else if (report.assessment !== "assessed") {
    lines.push(m.came_assessment_other());
  }
  return [
    ...lines,
    ...wiringLines(report.wirings),
    ...unstoppedLines(report.unstopped ?? []),
  ];
}

/** What putting the checks right, or reverting what was done, came to. */
type Righted = Extract<Came, { readonly kind: "repair" | "undo" | "reset" }>;

/** What putting the checks right, or reverting what was done, came to, line by line. */
function rightedLines(came: Righted, called: Called): readonly string[] {
  switch (came.kind) {
    case "repair":
      return repairLines(came.report);
    case "undo":
      return undoLines(came.report, called);
    case "reset":
      return resetLines(came.report);
  }
}

/** What acting on a plugin, a grant it holds or a setting came to. */
type Plugged = Extract<
  Came,
  { readonly kind: "plugins" | "credentials" | "settings" }
>;

/** What acting on a plugin, a grant it holds or a setting came to, line by line. */
function pluggingLines(came: Plugged, called: Called): readonly string[] {
  switch (came.kind) {
    case "plugins":
      return pluggedLines(came.report, called);
    case "credentials":
      return revokedLines(came.report);
    case "settings":
      return valuedLines(came.report);
  }
}

/** What getting room on the disk back, or cleaning the library, came to. */
type Roomed = Extract<Came, { readonly kind: "space" | "cleanup" }>;

/** What getting room on the disk back, or cleaning the library, came to, line by line. */
function roomLines(came: Roomed): readonly string[] {
  switch (came.kind) {
    case "space":
      return reclaimedLines(came.report);
    case "cleanup":
      return cleanedLines(came.report);
  }
}

/**
 * What a record of finished work says it came to, line by line.
 *
 * An outcome this page does not read says so in one line, so a record never
 * reads as though the work came to nothing. A grant of the operator's own is
 * named by what `called` names it, and by its setting where nothing was read.
 */
export function linesOf(
  came: Came,
  called: Called = NONE_CALLED,
): readonly string[] {
  const lines = [...actLines(came, called), ...lossLines(came)];
  return "report" in came && "guards" in came.report
    ? [...lines, ...ownGuardLines(came.report)]
    : lines;
}

/** What one record's own act came to, line by line. */
function actLines(came: Came, called: Called): readonly string[] {
  switch (came.kind) {
    case "lifecycle":
      return lifecycleLines(came.report);
    case "seed":
      return seedLines(came.report);
    case "doctor":
      return came.report.overall === "healthy"
        ? [gradingOf(came.report.overall).lead, m.came_checks_shown()]
        : [m.came_checks_shown()];
    case "repair":
    case "undo":
    case "reset":
      return rightedLines(came, called);
    case "backup":
    case "restore":
    case "bundle":
      return keptLines(came);
    case "quality":
    case "music":
    case "upgrade":
      return retunedLines(came);
    case "config":
      return configLines(came.report);
    case "invitation":
      return invitationLines(came.report);
    case "removal":
      return departureLines(came.report);
    case "handoff":
      return handoffLines(came.report);
    case "household":
      return householdLines(came.report);
    case "pairing":
      return pairingLines(came.report);
    case "certificate":
      return certificateLines(came.report);
    case "bandwidth":
      return lineLines(came.report);
    case "pausing":
      return pausingLines(came.report);
    case "update":
      return updateLines(came.report);
    case "plugins":
    case "credentials":
    case "settings":
      return pluggingLines(came, called);
    case "trace":
      return traceLines(came.report);
    case "walkthrough":
      return walkthroughLines(came.report);
    case "watch":
      return guardLines(came.report);
    case "hosting":
      return hostingLines(came.report);
    case "stored":
      return storedLines(came.report);
    case "uninstall":
      return uninstallLines(came.report);
    case "stop-seeding":
      return lettingLines(came.report);
    case "space":
    case "cleanup":
      return roomLines(came);
    case "substitution":
      return substitutedLines(came.report, called);
    case "ran":
      return ranLines(came.report);
    case "subtitles":
      return subtitlesLines(came.report);
    case "adoption":
    case "beside":
    case "import":
    case "replacement":
      return movedLines(came);
    case "unread":
      return [m.came_unread()];
  }
}

/**
 * What a record of finished work hands to somebody, as the code that carries
 * it: the address a hand-off points at. What an invitation gives to pass on is
 * told in `./passing`. Anything else hands nothing over.
 */
export function codesOf(came: Came): readonly Coded[] {
  if (came.kind === "handoff") return handoffCodes(came.report);
  return [];
}
