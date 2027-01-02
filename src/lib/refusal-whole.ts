/**
 * What a refusal holds beside its sentence, its meaning and its ways out: how
 * much it matters and where it stands, what caused it, how long to wait, and
 * what each step of a run that stopped part-way came to.
 *
 * It is read as something that arrived: a part that is missing is left out,
 * and a word this page was not built with is said as one.
 */
import type { Problem, Told as Whole } from "@lemonfiber/sdk-ts";
import { wordOfFixing, wordOfSeverity } from "./trouble";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** One step of a run that stopped part-way. */
type Step = NonNullable<Whole["steps"]>[number];

/** What one step came to, in words. */
function cameWord(came: Step["came"]): string {
  switch (came) {
    case "answered":
      return m.step_answered();
    case "skipped":
      return m.step_skipped();
    case "not-reached":
      return m.step_not_reached();
    case "unreachable":
      return m.step_unreachable();
    case "refused":
      return m.step_refused();
    case "withheld":
      return m.step_withheld();
    case "declined":
      return m.step_declined();
    case "unexpected":
      return m.step_unexpected();
    case "uncaptured":
      return m.step_uncaptured();
    case "oversized":
      return m.step_oversized();
    default:
      return m.step_unnamed();
  }
}

/** One step, in a line, with that it cannot be taken back where it landed. */
function stepLine({ recipe, step, came, landed }: Step): string {
  const said = {
    recipe: verbatim(recipe),
    step: verbatim(step),
    came: cameWord(came),
  };
  return landed ? m.step_landed(said) : m.step_came(said);
}

/** The sentence of each problem beneath this one, the nearest first. */
function causesOf(told: Partial<Whole>): readonly string[] {
  const { cause } = told;
  return cause === undefined || cause === null
    ? []
    : [m.refusal_because({ said: cause.summary }), ...causesOf(cause)];
}

/** How much it matters and where it stands, on one line, or nothing where neither came. */
function weighed(
  severity: Whole["severity"] | undefined,
  state: Whole["state"] | undefined,
): readonly string[] {
  const words = [
    ...(severity === undefined ? [] : [wordOfSeverity(severity)]),
    ...(state === undefined ? [] : [wordOfFixing(state)]),
  ];
  return words.length === 0 ? [] : [words.join(" · ")];
}

/** Everything a refusal holds that its sentence and its ways out do not say. */
export function besideRefusal(problem: Problem): readonly string[] {
  const told: Partial<Whole> = problem.told ?? {};
  const { severity, state, steps } = told;
  const wait = problem.retryAfterSeconds;
  return [
    ...causesOf(told),
    ...(wait === undefined ? [] : [m.refusal_wait({ count: wait })]),
    ...(steps ?? []).map(stepLine),
    ...weighed(severity, state),
  ];
}
