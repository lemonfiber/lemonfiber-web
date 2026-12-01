/**
 * What the suites of a player's controllers share: a clock that moves only
 * when the suite says so, and storage holding Kit's device.
 */
import type { Keeping } from "../lib/keeping";
import { deviceAt } from "../lib/played";
import type { Clock } from "./screening.svelte";

/** A clock standing at `at` milliseconds, firing what is due only when told. */
export function clock(at: number): Clock & {
  readonly fire: () => void;
  readonly set: number[];
} {
  let due: (() => void) | undefined;
  const set: number[] = [];
  return {
    set,
    now: () => at,
    after: (ms, then) => {
      set.push(ms);
      due = then;
      return () => {
        due = undefined;
      };
    },
    fire: () => {
      const then = due;
      due = undefined;
      then?.();
    },
  };
}

/** Storage holding Kit's device. */
export const kept = (): Keeping => {
  const held: Record<string, string> = { [deviceAt("kit")]: "kits-browser-1" };
  return {
    getItem: (key) => held[key] ?? null,
    setItem: (key, value) => {
      held[key] = value;
    },
  };
};
