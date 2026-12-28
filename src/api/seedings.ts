/** Wiring passes, as the console is handed them. */
import type { Wiring } from "@lemonfiber/sdk-ts/contract";
import type { Came, Seeded } from "../lib/came";

/** The report of a pass that came to `wirings`. */
export function seedReport(
  wirings: readonly Wiring[],
  rehearsed = false,
): Seeded {
  return {
    assessment: "assessed",
    rehearsed,
    unstopped: [],
    wirings: [...wirings],
  };
}

/** What such a pass came to. */
export function seeded(wirings: readonly Wiring[], rehearsed = false): Came {
  return { kind: "seed", report: seedReport(wirings, rehearsed) };
}
