/**
 * What each job said while it ran, by the name its accepting reply gave it.
 *
 * A wait counts its seconds in a line of its own each time, so a line that
 * differs from the one before it only in its figures takes its place. What is
 * kept is bounded, the oldest going first.
 */

/** The lines each job said so far. */
export type Lines = Readonly<Record<string, readonly string[]>>;

/** The most lines kept for one job. */
export const MOST = 40;

/** Whether two lines say the same but for their figures. */
function counts(one: string, other: string): boolean {
  const figures = /\d+/gu;
  return one.replace(figures, "") === other.replace(figures, "");
}

/** The lines said with one more, kept under the job that said it. */
export function toldWith(lines: Lines, job: string, line: string): Lines {
  const before = lines[job] ?? [];
  const last = before.at(-1);
  const kept =
    last !== undefined && counts(last, line) ? before.slice(0, -1) : before;
  return { ...lines, [job]: [...kept, line].slice(-MOST) };
}
