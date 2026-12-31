/**
 * How one service stands, and how far that lets a figure about it be trusted.
 */
import type { State } from "./state";
import type { Service } from "./wire";

/** Every state a service can be in, in the order the contract declares them. */
export const everyServiceState: readonly Service["state"][] = [
  "failed",
  "crash-looping",
  "unhealthy",
  "absent",
  "stopped",
  "starting",
  "running",
  "healthy",
  "host-managed",
];

/** Whether a service's state is one this console can name. */
export function isServiceState(state: Service["state"]): boolean {
  return everyServiceState.includes(state);
}

/**
 * How much a service's own state lets a figure about it be trusted.
 *
 * A service that is up but failing its own health check is showing figures that
 * were true once, which is what `quiet` means everywhere else. One the engine
 * does not run is not a thing this has ever measured.
 */
export function stateOfService(state: Service["state"]): State {
  switch (state) {
    case "healthy":
    case "running":
      return "known";
    case "starting":
      return "part";
    case "unhealthy":
      return "quiet";
    case "failed":
    case "crash-looping":
    case "stopped":
    case "absent":
      return "stopped";
    case "host-managed":
      return "unknown";
    default:
      return "unknown";
  }
}
