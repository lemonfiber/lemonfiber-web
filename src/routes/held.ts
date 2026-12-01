/**
 * What a member's own reads are stamped and drawn with: when each was last
 * answered, and what they may watch as the latest asking about them said.
 */
import type { Heard } from "../api/member";
import { answeredAt, silentSince, type Freshness } from "../lib/freshness";
import type { Access, Household } from "../lib/wire";

/** A source that has not answered yet stamps nothing. */
export const UNSTAMPED: Freshness = { kind: "never" };

/**
 * When a read was last answered: answered, or quiet since then where the
 * latest asking went unanswered.
 */
export function stampOf(
  at: number | undefined,
  silent: boolean,
  clock: number,
): Freshness {
  if (at === undefined) return UNSTAMPED;
  return silent ? silentSince(at, clock) : answeredAt(at, clock);
}

/** What they may watch, as an asking about them answered it and no other. */
export function accessOf(
  answer: Heard<Household> | undefined,
): Heard<readonly Access[]> | undefined {
  if (answer?.at !== "answered") return answer;
  return {
    at: "answered",
    value: answer.value.members.map((one) => one.access),
  };
}
