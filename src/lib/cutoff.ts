/**
 * What an offer waiting for its yes stops, whichever act came back with it.
 *
 * A restart and a switch name what they stop, a plugin's update and removal
 * what is interrupted, and anything that installs a part the running services
 * it stops and starts again. What is still downloading in those services is
 * read before the yes. An offer that stops nothing asks nothing.
 */
import {
  interruptedBy,
  interruptsNothing,
  stoppingServices,
  type After,
  type InFlightOf,
  type Interrupted,
} from "./inflight";
import { standingFill, type Offered as Fill } from "./filling";
import { unansweredStart } from "./offline";
import { standingPlug, type Offered } from "./plugging";
import { offeredStop, type Offered as Stop } from "./restarting";
import type { Work } from "./work";

/** Every service a plugin's reading says stops, each once, in the order given. */
export function stopsOfPlug(offered: Offered): readonly string[] {
  switch (offered.doing) {
    case "plugin-install":
      return offered.install.restarts;
    case "plugin-update": {
      const { interrupts, install } = offered.update;
      return [...new Set([...interrupts, ...install.restarts])];
    }
    case "plugin-remove":
      return offered.removal.interrupts;
    case "plugin-prove":
    case "plugin-run":
      return [];
  }
}

/** What a choice read stops: the service it replaces, and each other that starts again. */
export function stopsOfFill(offered: Fill): readonly string[] {
  return [...new Set([...offered.stops, ...offered.restarts])];
}

/** What becomes of what a choice stops: a service it replaces stays off. */
export function afterFill(offered: Fill): After {
  return offered.stops.length > 0 ? "off" : "back";
}

/** Every service agreeing to what a record offers stops, where it offers anything. */
export function stopsOf(work: Work): readonly string[] {
  const stop = offeredStop(work);
  if (stop !== undefined) {
    return [...new Set([...stop.stops, ...stop.restarts])];
  }
  const start = unansweredStart(work);
  if (start !== undefined) return start.restarts;
  const fill = standingFill([work]);
  if (fill !== undefined) return stopsOfFill(fill);
  const plug = standingPlug([work]);
  return plug === undefined ? [] : stopsOfPlug(plug);
}

/** What becomes of what agreeing to a plugin's reading stops: a removal takes it away. */
export function afterPlug(offered: Offered): After {
  return offered.doing === "plugin-remove" ? "gone" : "back";
}

/**
 * What becomes of what agreeing to a restart or a switch stops: what a switch
 * leaves out stays stopped until the operator starts it.
 */
export function afterStop(offered: Stop): After {
  return offered.doing === "switch" && offered.stops.length > 0
    ? "off"
    : "back";
}

/**
 * What an offer that stops these services would interrupt, as the stack says it,
 * `after` being what becomes of them.
 */
export function cutOff(
  inflight: InFlightOf,
  stops: readonly string[],
  after: After,
): Interrupted {
  return stops.length === 0
    ? interruptsNothing
    : interruptedBy(inflight(stoppingServices(stops)), false, after);
}
