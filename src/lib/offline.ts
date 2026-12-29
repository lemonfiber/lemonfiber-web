/**
 * The parts of this build a start, a switch or an update offers to install,
 * and the approvals they list, each given apart from the offer.
 *
 * A part whose service would take a privileged shape names the shape, what it
 * gives and the approval that grants it, written `<shape>@<service>`. Agreeing
 * to the offer approves none of them: each is turned on by itself, and the yes
 * carries every one turned on as `approved` beside the offer. lemonfiber
 * refuses an install a missing approval leaves short, with nothing written or
 * started, so the yes waits until every approval listed is given.
 *
 * A start that offers installs writes and starts nothing until it is answered:
 * it comes back with what is on offer and the offer's name, and the yes is the
 * same start carrying that name back.
 */
import { listed } from "./listed";
import type { Arguments } from "../api/acting";
import type { Lifecycle } from "./came";
import type { PluginTaking } from "./plugged";
import { updates } from "./bringing";
import { stepLine, type Updated } from "./updated";
import type { Work } from "./work";
import * as m from "../paraglide/messages.js";

/** One install a start or a switch offers, as the report names it. */
type Install = NonNullable<Lifecycle["installing"]>[number];

/** One move in place an update offers, as the report names it. */
type Move = NonNullable<Updated["moves"]>[number];

/** One part on offer, in the words the screen gives it. */
export interface Part {
  /** The plugin the bundle installs. */
  readonly plugin: string;
  /** What installing it comes to, or why its install could not be read. */
  readonly line: string;
  /** What else there is to read before agreeing to it. */
  readonly more: readonly string[];
  /** Every service it has take a privileged shape, with what the shape gives. */
  readonly taking: readonly PluginTaking[];
  /** Every approval it lists that no shape above names. */
  readonly besides: readonly string[];
}

/** The approvals `listed` holds that no shape in `taking` names. */
function besidesTaking(
  listed: readonly string[],
  taking: readonly PluginTaking[],
): readonly string[] {
  return listed.filter(
    (one) => !taking.some((shape) => shape.approval === one),
  );
}

/** Each install a start or a switch offers, as a part on offer. */
export function installsOf(installs: readonly Install[]): readonly Part[] {
  return installs.map((install) => {
    const taking = install.taking ?? [];
    return {
      plugin: install.plugin,
      line:
        install.why === undefined || install.why === null
          ? m.offline_install({ plugin: install.plugin })
          : m.offline_unread({ plugin: install.plugin, why: install.why }),
      more: [],
      taking,
      besides: besidesTaking(install.approvals ?? [], taking),
    };
  });
}

/** What becomes of one part: where a step of it is refused, lemonfiber takes none. */
function movingLine(move: Move): string {
  const refused = (move.changes ?? []).some((change) => change.refused);
  if (updates(move)) {
    return refused ? m.offline_not_updated(move) : m.offline_update(move);
  }
  return refused ? m.offline_not_moved(move) : m.offline_move(move);
}

/** What a move or an update of a plugin asks its reader to know besides. */
function movingLines(move: Move): readonly string[] {
  const { shipped_in: release, withdrawn: why, interrupts = [] } = move;
  return [
    ...(release === undefined || release === null
      ? []
      : [m.offline_shipped({ release })]),
    ...(why === undefined || why === null
      ? []
      : [m.offline_withdrawn({ why })]),
    ...(interrupts.length === 0
      ? []
      : [m.offline_stops({ services: listed(interrupts) })]),
    ...(move.changes ?? []).map(stepLine),
  ];
}

/** Each move in place and each update of a plugin an update offers, as a part on offer. */
export function movesOf(moves: readonly Move[]): readonly Part[] {
  return moves.map((move) => {
    const taking = move.taking ?? [];
    return {
      plugin: move.plugin,
      line: movingLine(move),
      more: movingLines(move),
      taking,
      besides: besidesTaking(move.approvals ?? [], taking),
    };
  });
}

/** Every approval `parts` list, each once, in the order they list them. */
export function approvalsOf(parts: readonly Part[]): readonly string[] {
  const every = parts.flatMap((part) => [
    ...part.taking.map((shape) => shape.approval),
    ...part.besides,
  ]);
  return every.filter((one, at) => every.indexOf(one) === at);
}

/** Whether every approval `parts` list is among `approved`. */
export function everyGiven(
  parts: readonly Part[],
  approved: readonly string[],
): boolean {
  return approvalsOf(parts).every((one) => approved.includes(one));
}

/** `approved` with `approval` turned on, or off where it was on. */
export function flipped(
  approved: readonly string[],
  approval: string,
): readonly string[] {
  return approved.includes(approval)
    ? approved.filter((one) => one !== approval)
    : [...approved, approval];
}

/** `given` carrying `approved` beside its offer, where any approval is given. */
export function approving(
  given: Arguments,
  approved: readonly string[],
): Arguments {
  return approved.length === 0 ? given : { ...given, approved: [...approved] };
}

/** A start that installed and started nothing for want of a yes to its installs. */
export interface Unanswered {
  /** The record, which is what answering the offer puts away. */
  readonly id: string;
  /** Whether it named forms, which the yes is named by as well. */
  readonly scoped: boolean;
  /** What the start was given, which the yes asks again. */
  readonly given: Arguments;
  /** The name the offer gave itself, which the yes carries. */
  readonly offer: string;
  /** Every part on offer. */
  readonly parts: readonly Part[];
  /** Every running service installing them stops and starts again. */
  readonly restarts: readonly string[];
}

/**
 * The start a record holds that started nothing because nobody answered the
 * installs it offers, where it holds one: a start, not a rehearsal, that ran
 * no command and came back naming installs under an offer.
 */
export function unansweredStart(work: Work): Unanswered | undefined {
  if (work.doing !== "up" || work.at !== "done") return undefined;
  if (work.came.kind !== "lifecycle") return undefined;
  const { report } = work.came;
  const installs = report.installing ?? [];
  const offer = report.offer ?? undefined;
  if (report.rehearsed || report.command.length > 0 || installs.length === 0) {
    return undefined;
  }
  if (offer === undefined) return undefined;
  return {
    id: work.id,
    scoped: work.scoped,
    given: work.given,
    offer,
    parts: installsOf(installs),
    restarts: report.restarts,
  };
}

/** What the yes to an unanswered start sends: the same start, answering its offer. */
export function agreedStart(
  unanswered: Unanswered,
  approved: readonly string[],
): Arguments {
  return approving({ ...unanswered.given, offer: unanswered.offer }, approved);
}
