/**
 * What an act that went through leaves behind it.
 *
 * Two things can be left. A step that follows the act can fail to come through,
 * such as the proxy's routes after an install, and the act is then not fully
 * done. A run of a service on its schedule can go on after a stop that does not
 * reach it, which ends by itself and takes nothing from the act.
 *
 * Why, and what to do about it, are lemonfiber's own words, passed through
 * unchanged.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { leftByRestore } from "./afterrestore";
import type { Came } from "./came";
import { given } from "./readout";
import * as m from "../paraglide/messages.js";

/** A step after an act that did not come through. */
export type Unsettled = NonNullable<
  ByKind["lifecycle"]["data"]["unsettled"]
>[number];

/** A scheduled run a stop left going. */
type StillGoing = NonNullable<
  ByKind["lifecycle"]["data"]["still_going"]
>[number];

/** One thing left behind, and what there is to do about it. */
export interface Left {
  /** What it is, and why. */
  readonly said: string;
  /** What to do about it. */
  readonly act: string;
  /** Each command that does it, or where to look, word for word, in the order to type them. */
  readonly commands: readonly string[];
}

/** Each step after what `came` names that did not come through. */
export function unsettledAfter(came: Came): readonly Unsettled[] {
  const named =
    "report" in came && "unsettled" in came.report
      ? came.report.unsettled
      : undefined;
  return named ?? [];
}

/** Each scheduled run that goes on after what `came` names. */
function goingAfter(came: Came): readonly StillGoing[] {
  const named =
    "report" in came && "still_going" in came.report
      ? came.report.still_going
      : undefined;
  return named ?? [];
}

/** Each of `steps`, with why it did not come through and its way out. */
export function leftBySteps(steps: readonly Unsettled[]): readonly Left[] {
  return steps.map(({ step, why, remedy }) => ({
    said: m.left_step({ step, why }),
    act: remedy.action,
    commands: given(remedy.detail) ? [remedy.detail] : [],
  }));
}

/** What a restore leaves behind it, where `came` names one that went through. */
function leftBehindRestore(came: Came): readonly Left[] {
  return came.kind === "restore" && given(came.report.done)
    ? leftByRestore(came.report.done)
    : [];
}

/** Everything what `came` names leaves behind it. */
export function leftBy(came: Came): readonly Left[] {
  return [
    ...leftBehindRestore(came),
    ...leftBySteps(unsettledAfter(came)),
    ...goingAfter(came).map(({ service, stop }) => ({
      said: m.left_going({ service }),
      act: m.left_going_ends(),
      commands: [stop],
    })),
  ];
}
