/**
 * Figures the wire states as numbers, written as an operator reads them.
 *
 * Nothing here decides anything. A count of bytes and a count of bytes a second
 * are the same figure in different clothes, and both are the server's, so this
 * only chooses the unit and how many digits survive it.
 *
 * No words: a unit is a symbol rather than a sentence, and a figure is data.
 */

/** The units a count of bytes is written in, largest first, with the bytes in one. */
const UNITS = [
  ["TiB", 1024 ** 4],
  ["GiB", 1024 ** 3],
  ["MiB", 1024 ** 2],
  ["KiB", 1024],
] as const;

/** The parts of a unit a figure is written to. */
const TENTHS = 10;

/** What a percentage is out of. */
const WHOLE = 100;

/**
 * How many bytes, in the largest unit there is one whole of, to the nearest
 * tenth: the figure and the unit the terminal writes for the same count.
 *
 * A negative count is a count of nothing: bytes free is a measure of what is
 * there, and less than none of it is not a state a disk can be in.
 */
export function bytes(count: number): string {
  const held = Math.max(0, Math.round(count));
  const found = UNITS.find(([, one]) => held >= one);
  if (found === undefined) return `${String(held)} B`;
  const [unit, one] = found;
  const tenths = Math.floor(((held % one) * TENTHS + one / 2) / one);
  const all = Math.floor(held / one) * TENTHS + tenths;
  return `${(all / TENTHS).toFixed(1)} ${unit}`;
}

/**
 * How many bytes a second.
 */
export function rate(perSecond: number): string {
  return `${bytes(perSecond)}/s`;
}

/**
 * How many of something.
 */
export function tally(count: number): string {
  return String(Math.round(count));
}

/**
 * A percentage from zero to a hundred, as the share from zero to one that a
 * bar is drawn from.
 */
export function share(percent: number): number {
  return percent / WHOLE;
}
