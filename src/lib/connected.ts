/**
 * What a wiring pass left to be connected.
 *
 * A pass ends whether or not every connection was made, so that it ended says
 * nothing of whether the services reach each other. A connection it skipped,
 * could not make, refused or found in conflict is still to be made; every other
 * way one can turn out is how lemonfiber leaves it. A pass that only said what
 * it would do left nothing behind.
 */
import type { Came } from "./came";

/** Every way a connection can turn out that leaves it to be made. */
const LEFT: ReadonlySet<string> = new Set([
  "skipped",
  "failed",
  "refused",
  "conflicted",
]);

/** The connections `came` left to be made, or none where it made no pass. */
export function unconnected(came: Came): readonly string[] {
  if (came.kind !== "seed" || came.report.rehearsed) return [];
  return came.report.wirings
    .filter((wiring) => LEFT.has(wiring.state.state))
    .map((wiring) => wiring.connection);
}
