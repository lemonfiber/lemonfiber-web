/**
 * Whether an act that ended also went through, as its report says it.
 *
 * Work can finish and have failed: Compose ends with a status of its own, an
 * update can stop part of the way, and a removal can leave something behind. A
 * record of one is headed as that and never as finished. What a report calls a
 * failure is what lemonfiber's own command line ends on as one. A rehearsal, a
 * reading and an offer waiting for its yes change nothing, so none of them
 * fails.
 */
import type { Came } from "./came";
import { given } from "./readout";

/** How far short of going through an act fell: none of it, or a part. */
export type Failure = "whole" | "part";

/** The report of one kind of finished work. */
type Of<K extends Came["kind"]> = Extract<
  Came,
  { readonly kind: K; readonly report: unknown }
>["report"];

/** Whether a list a report may leave out names anything. */
function any(listed: readonly unknown[] | undefined): boolean {
  return (listed ?? []).length > 0;
}

/** A part where any of it went through, and otherwise the whole. */
function partIf(some: boolean): Failure {
  return some ? "part" : "whole";
}

/** How far short an act fell of whose `every` part `failed` are the ones that did not go through. */
function shortOf(failed: number, every: number): Failure | undefined {
  return failed === 0 ? undefined : partIf(failed < every);
}

/** Whether a start, stop, switch, restart or fetch ran its command. */
function ranCommand(report: Of<"lifecycle">): boolean {
  return !report.rehearsed && !given(report.held) && report.command.length > 0;
}

/** Whether a start, stop, switch, restart or fetch ran its command, and it did not go through. */
export function isFailedRun(report: Of<"lifecycle">): boolean {
  return ranCommand(report) && report.status !== 0;
}

/** Whether a choice of quality was held back until it is said yes to. */
export function isHeldChoice(came: Came): boolean {
  return came.kind === "quality" && came.report.disposition === "held";
}

/** Whether a start, stop, switch, restart or fetch ended with nothing run and nothing rehearsed. */
export function isUnrun(
  came: Came,
): came is Extract<Came, { readonly kind: "lifecycle" }> {
  return (
    came.kind === "lifecycle" &&
    !came.report.rehearsed &&
    !ranCommand(came.report)
  );
}

/** How far short a start, stop, switch, restart or fetch fell. */
function shortRun(report: Of<"lifecycle">): Failure | undefined {
  if (isFailedRun(report)) return "whole";
  if (any(report.down)) return "part";
  return ranCommand(report) && (any(report.unclaimed) || any(report.unstopped))
    ? "part"
    : undefined;
}

/** How far short an update that was agreed to fell. */
function shortUpdate(report: Of<"update">): Failure | undefined {
  if (report.rehearsed || !report.confirmed) return undefined;
  if (report.state === "failed") return "whole";
  return report.state === "partial" ||
    given(report.halted) ||
    any(report.unclaimed) ||
    any(report.unstopped)
    ? "part"
    : undefined;
}

/** How far short the repairs carried out fell: each whose check does not pass now. */
function shortRepair({ mended }: Of<"repair">): Failure | undefined {
  const left = mended.filter(({ outcome }) => outcome.outcome !== "fixed");
  return shortOf(left.length, mended.length);
}

/** How far short a reset that was agreed to fell. */
function shortReset(report: Of<"reset">): Failure | undefined {
  return report.confirmed && (any(report.unstopped) || any(report.not_put_back))
    ? "part"
    : undefined;
}

/** How far short taking somebody out of the household fell. */
function shortDeparture(report: Of<"removal">): Failure | undefined {
  if (report.rehearsed || !report.confirmed) return undefined;
  if (report.revoked === "nothing") return "whole";
  return report.revoked === "media-server-only" ? "part" : undefined;
}

/** How far short replacing a credential fell, each thing still holding the old one among it. */
function shortRotation(report: Of<"credentials">): Failure | undefined {
  const rotated = report.rotated ?? undefined;
  if (rotated === undefined) return undefined;
  const { settled } = rotated.settled;
  if (settled === "rehearsed") return undefined;
  if (settled === "replaced-unproven") return "part";
  if (settled !== "replaced") return "whole";
  return isStranding(rotated.consumers) ? "part" : undefined;
}

/** Whether a changed credential did not reach something that reads it. */
function isStranding(
  consumers: NonNullable<Of<"config">["consumers"]> | undefined,
): boolean {
  return (consumers ?? []).some(({ reach }) => reach.reach === "failed");
}

/** How far short a changed setting of lemonfiber's own fell. */
function shortConfig(report: Of<"config">): Failure | undefined {
  if (report.rehearsed) return undefined;
  if (report.review?.stance === "blocked") return "whole";
  return isStranding(report.consumers) ? "part" : undefined;
}

/** What a changed setting and an entered secret both say of the services that read them. */
interface Taken {
  readonly unrestarted?: string | null | undefined;
  readonly unasked?: string | null | undefined;
  readonly stopped: readonly string[];
  readonly unstopped: readonly unknown[];
}

/** Whether what was `kept` did not come through whole in the services that read it. */
function isHalfTaken(taken: Taken | undefined, kept: boolean): boolean {
  if (taken === undefined) return false;
  return (
    (kept && given(taken.unrestarted)) ||
    given(taken.unasked) ||
    any(taken.stopped) ||
    any(taken.unstopped)
  );
}

/** How far short a changed setting or an entered secret of a service fell. */
function shortSetting(report: Of<"settings">): Failure | undefined {
  const change = report.change ?? undefined;
  const entered = report.entered ?? undefined;
  return isHalfTaken(change, change?.applied === true) ||
    isHalfTaken(entered, entered?.held === true)
    ? "part"
    : undefined;
}

/** How far short pausing or resuming the download clients fell. */
function shortPause(report: Of<"pausing">): Failure | undefined {
  if (report.rehearsed) return undefined;
  const wanted = report.asked === "pause" ? "stopped" : "fetching";
  const left = report.clients.filter(({ now }) => now !== wanted);
  return shortOf(left.length, report.clients.length);
}

/** One download client, as the sharing of the line reports it. */
type Client = Of<"bandwidth">["clients"][number];

/** Whether a client is not held to what it was asked for. */
function isUnheld({ answer, pulling }: Client): boolean {
  if (pulling === "stopped" || answer.answered === "silent") return true;
  return [answer.down.verdict, answer.up.verdict].some(
    (verdict) => verdict === "ignored" || verdict === "overrunning",
  );
}

/** How far short writing the limits of the line to the clients fell. */
function shortLimits(report: Of<"bandwidth">): Failure | undefined {
  if (!report.applied) return undefined;
  const left = report.clients.filter(isUnheld);
  return shortOf(left.length, report.clients.length);
}

/** How far short an act that takes things away fell, by what it took and what it left. */
function shortRemoval(
  gone: readonly unknown[],
  left: readonly unknown[],
): Failure | undefined {
  return shortOf(left.length, gone.length + left.length);
}

/** How far short getting room on the disk back fell. */
function shortSpace(report: Of<"space">): Failure | undefined {
  const taken = report.reclaimed ?? undefined;
  return taken === undefined || taken.rehearsed
    ? undefined
    : shortRemoval(taken.gone, taken.left);
}

/** How far short forgetting what lemonfiber keeps fell. */
function shortForgetting({ removal }: Of<"stored">): Failure | undefined {
  return removal.state === "done"
    ? shortRemoval(removal.gone, removal.left)
    : undefined;
}

/** How far short taking the stack off this machine fell. */
function shortUninstall({ removal }: Of<"uninstall">): Failure | undefined {
  return removal.state === "partial"
    ? partIf(removal.gone.length > 0)
    : undefined;
}

/** How far short an act on a plugin fell: put back, or with something of it left. */
function shortPlugin(report: Of<"plugins">): Failure | undefined {
  if (report.rehearsed) return undefined;
  const { install, proof, removal, update } = report;
  if (given(update?.restored)) return "whole";
  if (proof?.asked === true && !proof.cleared) return "whole";
  if (given(install) && !install.recorded && given(install.reversed)) {
    return "whole";
  }
  return removal?.removed === true && any(removal.went_back.left)
    ? "part"
    : undefined;
}

/** How far short syncing the chosen quality fell. */
function shortQuality(report: Of<"quality">): Failure | undefined {
  if (report.rehearsed || report.disposition !== "synced") return undefined;
  const asked = (report.sync ?? []).filter(({ applied }) => given(applied));
  const left = asked.filter(({ applied }) => applied?.outcome === "refused");
  return shortOf(left.length, asked.length);
}

/** How far short asking the services for better files fell. */
function shortUpgrade(report: Of<"upgrade">): Failure | undefined {
  if (report.rehearsed || !report.confirmed) return undefined;
  const states = new Set(report.media.map(({ outcome }) => outcome?.state));
  const started = states.has("started");
  return states.has("failed") || !started ? partIf(started) : undefined;
}

/** How far short a format chosen for music fell: recorded, and not taken by its service. */
function shortMusic(report: Of<"music">): Failure | undefined {
  return report.outcome?.state === "failed" ? "part" : undefined;
}

/** How far short a fetch of subtitles fell. */
function shortSubtitles(report: Of<"subtitles">): Failure | undefined {
  const fetched = report.fetched ?? [];
  const left = fetched.filter(({ outcome }) => outcome.state === "unanswered");
  return shortOf(left.length, fetched.length);
}

/** Any act on a setup already here, as far as each says alike whether it went ahead. */
interface Move {
  readonly rehearsed: boolean;
  readonly refusal?: string | null | undefined;
}

/** How far short an act on a setup already here fell, `then` being what it left where it went ahead. */
function shortMove(report: Move, then?: Failure): Failure | undefined {
  if (report.rehearsed) return undefined;
  return given(report.refusal) ? "whole" : then;
}

/** How far short carrying an operator's records across fell. */
function shortImport(report: Of<"import">): Failure | undefined {
  return report.stance === "applied"
    ? shortMove(report, shortRemoval(report.carried, report.not_carried))
    : shortMove(report);
}

/** Every kind of work that has a report. */
type Kind = Extract<Came, { readonly report: unknown }>["kind"];

/** How far short each kind of act fell, for each that can fall short. */
const SHORT: {
  readonly [K in Kind]?: (report: Of<K>) => Failure | undefined;
} = {
  lifecycle: shortRun,
  update: shortUpdate,
  seed: ({ rehearsed, unstopped }) =>
    !rehearsed && any(unstopped) ? "part" : undefined,
  repair: shortRepair,
  reset: shortReset,
  removal: shortDeparture,
  credentials: shortRotation,
  config: shortConfig,
  settings: shortSetting,
  pausing: shortPause,
  bandwidth: shortLimits,
  space: shortSpace,
  stored: shortForgetting,
  uninstall: shortUninstall,
  plugins: shortPlugin,
  substitution: ({ applied, unran }) =>
    applied && any(unran) ? "part" : undefined,
  quality: shortQuality,
  music: shortMusic,
  upgrade: shortUpgrade,
  subtitles: shortSubtitles,
  adoption: (report) => shortMove(report),
  beside: (report) => shortMove(report),
  import: shortImport,
  replacement: (report) =>
    shortMove(report, shortRemoval(report.stopped, report.still_running)),
  handoff: ({ state }) =>
    state === "failed" || state === "unprovisioned" ? "whole" : undefined,
  walkthrough: ({ state }) => (state === "failed" ? "whole" : undefined),
};

/** How far short one report of its kind fell. */
function shortOfKind<K extends Kind>(
  kind: K,
  report: Of<K>,
): Failure | undefined {
  return SHORT[kind]?.(report);
}

/** How far short of going through what `came` names fell, or nothing where it did not. */
export function failureOf(came: Came): Failure | undefined {
  return came.kind === "unread"
    ? undefined
    : shortOfKind(came.kind, came.report);
}
