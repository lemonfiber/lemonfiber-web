/**
 * What a refusal holds beside its sentence and its ways out, as a piece both
 * surfaces share says it.
 *
 * The operator's screens hand down the words for it. A member's hand none, so
 * nothing of it is drawn there and the operator's words never reach them.
 */
import type { Problem } from "@lemonfiber/sdk-ts";
import { getContext, setContext } from "svelte";

/** Everything a refusal holds that is not said elsewhere, in lines. */
export type Whole = (problem: Problem) => readonly string[];

const WHOLE = Symbol("whole");

/** Hand the words for it to everything this component draws. */
export function handWhole(whole: Whole): void {
  setContext(WHOLE, whole);
}

/** The words for it here, or none of it where none were handed down. */
export function wholeHere(): Whole {
  return getContext<Whole | undefined>(WHOLE) ?? (() => []);
}

/** The words for it as a component's context holds them, for one mounted on its own. */
export function wholeIn(whole: Whole): [symbol, Whole] {
  return [WHOLE, whole];
}
