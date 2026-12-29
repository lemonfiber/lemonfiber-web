/**
 * What an update of the stack brings each part to, in words: a part taking the
 * place of the stack's own service, or a plugin going from the version it was
 * installed at to this build's.
 *
 * lemonfiber sends both in one list, and says which by the version a plugin
 * goes from. A plugin that is only updated takes nothing's place, and is never
 * said to.
 */
import type { Lifecycle } from "./came";
import type { Updated } from "./updated";
import { listed } from "./listed";
import * as m from "../paraglide/messages.js";

/** One part an update brings, or brought, to this build. */
type Brought = NonNullable<Updated["moved"]>[number];

/** The version a plugin goes from, where it is updated rather than moved in place. */
interface From {
  readonly from?: string | null;
}

/** Whether a part is a plugin going from one version to another. */
export function updates<T extends From>(
  part: T,
): part is T & { readonly from: string } {
  return part.from !== undefined && part.from !== null;
}

/** What became of each part an update brought to this build, with why where it did not. */
export function broughtLines(
  parts: readonly Brought[] | undefined,
): readonly string[] {
  return (parts ?? []).flatMap((part) => [
    becameLine(part),
    ...(part.why === undefined || part.why === null ? [] : [part.why]),
  ]);
}

/** What became of one part. */
function becameLine(part: Brought): string {
  if (updates(part))
    return part.taken ? m.bring_updated(part) : m.bring_not_updated(part);
  return part.taken ? m.bring_moved(part) : m.bring_not_moved(part);
}

/** What an act's report says of lemonfiber's own guards, and whether it did anything. */
interface Guarded {
  readonly guards?: readonly Brought[];
  /** Whether nothing was done, and the report says what would be. */
  readonly rehearsed: boolean;
  /** Whether a yes was given, where the act asks one. */
  readonly confirmed?: boolean;
}

/**
 * What became of lemonfiber's own guards, which an act moves with no yes of
 * their own; where nothing was done yet, what would. A guard on a reading is
 * never taken yet, so only a reason says that it would stay.
 */
export function ownGuardLines(report: Guarded): readonly string[] {
  return report.rehearsed || report.confirmed === false
    ? (report.guards ?? []).flatMap(wouldLines)
    : broughtLines(report.guards);
}

/** What one guard would do, or why it stays as it is. */
function wouldLines(guard: Brought): readonly string[] {
  if (guard.why !== undefined && guard.why !== null) {
    return [m.bring_would_stay({ plugin: guard.plugin }), guard.why];
  }
  return [
    updates(guard) ? m.bring_would_update(guard) : m.bring_would_move(guard),
  ];
}

/** The parts a start names as behind this build, which an update of the stack brings along. */
export function behindLines(moves: Lifecycle["moves"]): readonly string[] {
  const names = (moves ?? []).map((move) => move.plugin);
  return names.length === 0 ? [] : [m.bring_behind({ names: listed(names) })];
}

/** What a start left running that the project does not stand for, and what it left out. */
export function strayLines(
  report: Pick<
    Lifecycle,
    "left_over" | "outside_fence" | "passing" | "unwatched"
  >,
): readonly string[] {
  const lines: string[] = (report.left_over ?? []).flatMap((one) => [
    m.bring_left_over({ service: one.service, command: one.remove }),
    ...(one.cut_off === true
      ? [m.bring_cut_off({ service: one.service })]
      : []),
  ]);
  const outside = report.outside_fence ?? [];
  if (outside.length > 0) {
    lines.push(m.bring_outside_fence({ names: listed(outside) }));
  }
  if (report.unwatched !== undefined && report.unwatched !== null) {
    lines.push(report.unwatched);
  } else if (report.passing !== undefined && report.passing !== null) {
    lines.push(m.bring_unpassed({ why: report.passing }));
  }
  return lines;
}

/** What an update left stopped, and what it could not bring back. */
export function stoppedLines(
  report: Pick<Updated, "left_stopped" | "stayed_down">,
): readonly string[] {
  const left = report.left_stopped ?? [];
  return [
    ...(left.length > 0 ? [m.bring_left_stopped({ names: listed(left) })] : []),
    ...(report.stayed_down ?? []).map((one) => m.bring_stayed_down(one)),
  ];
}
