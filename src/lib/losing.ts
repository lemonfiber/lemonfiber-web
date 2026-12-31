/**
 * What the outside watcher loses to an act: each monitor taken from it, with
 * the history that goes with it for good, or why one is kept back.
 *
 * lemonfiber says it in one text of its own, on a reading as on the act. On a
 * reading it is read before the yes, since the history cannot be brought back;
 * on the act it stands among what the act came to.
 */
import type { Came } from "./came";
import { said } from "./said";
import type { Work } from "./work";

/** What an act took from the outside watcher, or would take, in lemonfiber's words. */
function lossIn(came: Came): string | undefined {
  if (!("report" in came) || !("watched" in came.report)) return undefined;
  const { watched } = came.report;
  return said(watched) ? watched : undefined;
}

/** Whether what came back is a reading that waits for a yes. */
function isReading(came: Came): boolean {
  if (came.kind === "plugins" || came.kind === "settings") {
    return came.report.rehearsed;
  }
  if (came.kind === "reset" || came.kind === "update") {
    return !came.report.confirmed;
  }
  return came.kind === "substitution" && !came.report.applied;
}

/** What an act took from the outside watcher, as a line of what it came to. */
export function lossLines(came: Came): readonly string[] {
  const loss = lossIn(came);
  return loss === undefined || isReading(came) ? [] : [loss];
}

/** What agreeing to the record of this name would take from the outside watcher. */
export function lossBefore(
  work: readonly Work[],
  id: string,
): string | undefined {
  const one = work.find((record) => record.id === id);
  return one?.at === "done" ? lossIn(one.came) : undefined;
}
