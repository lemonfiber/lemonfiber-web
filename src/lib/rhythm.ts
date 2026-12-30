/**
 * How a command this machine keeps running has been waking, in lines.
 *
 * lemonfiber says whether each one wakes on time, since only it can tell a
 * machine that slept from a command that stopped. Nothing here is worked out
 * from a clock, and a state with no word here is told as one not known.
 */
import type { Hosted } from "./removed";
import { stamped, whenOf } from "./instant";
import { given } from "./readout";
import * as m from "../paraglide/messages.js";

/** How one command that wakes on a rhythm has been waking. */
export type Wakes = NonNullable<Hosted["commands"][number]["wakes"]>;

/** Whether it wakes on time, in a sentence. */
function stateLine(state: Wakes["state"]): string {
  switch (state) {
    case "on-time":
      return m.wakes_on_time();
    case "late":
      return m.wakes_late();
    case "unknown":
      return m.wakes_unknown();
    default:
      return m.wakes_unknown();
  }
}

/** When it last finished a run, or that it never did where the stack knows how it wakes. */
function lastLines({ state, last_completed: last }: Wakes): readonly string[] {
  if (stamped(last)) return [m.wakes_last({ when: whenOf(last) })];
  return state === "on-time" || state === "late" ? [m.wakes_never()] : [];
}

/**
 * Whether a command wakes on time, when it last finished a run or that it
 * never did, and why its last run came to nothing where that was kept.
 */
export function wakesLines(wakes: Wakes): readonly string[] {
  const { state, missed } = wakes;
  const lines = [stateLine(state), ...lastLines(wakes)];
  if (given(missed)) {
    lines.push(m.wakes_missed({ when: whenOf(missed.at), why: missed.why }));
  }
  return lines;
}
