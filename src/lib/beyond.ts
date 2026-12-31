/**
 * What a start, a restart or a switch costs beyond the act itself, read before
 * the yes: what lemonfiber would stop looking after, with the start that keeps
 * it, and each stopped service whose container would be created again.
 *
 * What the act came to says the same among its own lines.
 */
import { againLines } from "./again";
import { said } from "./said";
import type { Work } from "./work";

/** What agreeing to the record of this name would cost besides, line by line. */
export function beyondBefore(
  work: readonly Work[],
  id: string,
): readonly string[] {
  const one = work.find((record) => record.id === id);
  if (one?.at !== "done" || one.came.kind !== "lifecycle") return [];
  const { narrowed, created_again: created } = one.came.report;
  return [...(said(narrowed) ? [narrowed] : []), ...againLines(created, true)];
}
