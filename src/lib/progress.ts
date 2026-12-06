/**
 * How far through a title a member is, as the player in this browser says it,
 * in the terms the `watched` action takes: whole seconds in, and whether they
 * finished it.
 *
 * A title nobody has started says nothing, so opening a player and putting it
 * away again records nothing.
 */

/** How far through a title a member is. */
export interface Progress {
  /** How far in, in whole seconds. */
  readonly position: number;
  /** Whether they finished it. */
  readonly ended: boolean;
}

/** What a player says of where it stands. */
export interface Playhead {
  /** How far in it is, in seconds. */
  readonly currentTime: number;
  /** Whether it played to the end. */
  readonly ended: boolean;
}

/** Where a player stands, or nothing where it has not started. */
export function progressOf(head: Playhead): Progress | undefined {
  const position = Math.floor(head.currentTime);
  if (head.ended) return { position, ended: true };
  return position > 0 ? { position, ended: false } : undefined;
}

/** Whether two reports say the same, so the second need not be sent. */
export function sameProgress(
  one: Progress,
  other: Progress | undefined,
): boolean {
  return one.position === other?.position && one.ended === other.ended;
}
