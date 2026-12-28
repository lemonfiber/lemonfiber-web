/**
 * How a line lemonfiber wrote is drawn by a piece both surfaces share.
 *
 * The console draws one with its terms explained where they stand, and hands
 * the component that does so down here. A member's screen hands none, so the
 * line is drawn as it reads and the console's glossary never reaches it.
 */
import type { Component } from "svelte";
import { getContext, setContext } from "svelte";

/** Draws one line of text. */
export type Line = Component<{ text: string }>;

const LINES = Symbol("lines");

/** Hand how lines are drawn to everything this component draws. */
export function handLines(line: Line): void {
  setContext(LINES, line);
}

/** How lines are drawn here, where anything was handed down. */
export function linesHere(): Line | undefined {
  return getContext<Line | undefined>(LINES);
}

/** How lines are drawn as a component's context holds it, for one mounted on its own. */
export function linesIn(line: Line): [symbol, Line] {
  return [LINES, line];
}
