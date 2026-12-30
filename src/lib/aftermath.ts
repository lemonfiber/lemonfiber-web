/**
 * What an act leaves behind it.
 *
 * Two things can be left. A step that follows the act can fail to come through,
 * such as the proxy's routes after an install, and the act is then not fully
 * done. Where the act itself failed, such a step is said as left by what was done
 * before it failed, so it never reads as an act that went through. A run of a service on its schedule can go on after a stop that does not
 * reach it, which ends by itself and takes nothing from the act.
 *
 * Why, and what to do about it, are lemonfiber's own words, passed through
 * unchanged.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Came } from "./came";
import { isCopyable, type Runs } from "./copyable";
import { failureOf } from "./failed";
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
  /** Where to look for it, where that is said and is no command. */
  readonly look?: string | undefined;
  /** Each command that does it, word for word, in the order to type them. */
  readonly commands: readonly string[];
  /** What those commands run, lemonfiber itself where it is left out. */
  readonly runs?: Runs;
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

/**
 * Where a remedy's detail stands: with the commands where it may be offered to
 * be copied and run, and otherwise as where to look.
 */
function placed(
  detail: string | null | undefined,
): Pick<Left, "look" | "commands"> {
  if (!given(detail)) return { commands: [] };
  return isCopyable(detail)
    ? { commands: [detail] }
    : { look: detail, commands: [] };
}

/**
 * Each of `steps`, with why it did not come through and its way out, `failed`
 * being whether the act they follow did.
 */
export function leftBySteps(
  steps: readonly Unsettled[],
  failed: boolean,
): readonly Left[] {
  return steps.map(({ step, why, remedy }) => ({
    said: failed
      ? m.left_step_failed({ step, why })
      : m.left_step({ step, why }),
    act: remedy.action,
    ...placed(remedy.detail),
  }));
}

/** Everything what `came` names leaves behind it. */
export function leftBy(came: Came): readonly Left[] {
  return [
    ...leftBySteps(unsettledAfter(came), failureOf(came) === "whole"),
    ...goingAfter(came).map(({ service, stop }) => ({
      said: m.left_going({ service }),
      act: m.left_going_ends(),
      commands: [stop],
      runs: "stop" as const,
    })),
  ];
}
