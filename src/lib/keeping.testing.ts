/**
 * Browser storage as the suites stand it in: one that keeps what it is given,
 * and one that throws wherever it is touched.
 */
import type { Keeping } from "./keeping";

/** A browser's storage, held in a record the suite can read back. */
export function keptIn(held: Record<string, string> = {}): Keeping & {
  readonly held: Record<string, string>;
} {
  return {
    held,
    getItem: (key) => held[key] ?? null,
    setItem: (key, value) => {
      held[key] = value;
    },
  };
}

/** A browser that keeps nothing, and says so by throwing. */
export const refusing: Keeping = {
  getItem: () => {
    throw new Error("storage is switched off");
  },
  setItem: () => {
    throw new Error("storage is switched off");
  },
};
