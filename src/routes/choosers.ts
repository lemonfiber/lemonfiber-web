/**
 * What choosing the service that fills a capability asks for, handed down to
 * whatever leads to that choice.
 *
 * Held by the screen that draws the choice, and asked of by a plugin's reading
 * and its answer. Where nothing holds it, each says what it says and leads
 * nowhere.
 */
import { getContext, setContext } from "svelte";
import type { Filler } from "../lib/filling";

const CHOOSER = Symbol("chooser");

/** The choice, and how a reader is brought to it. */
export interface Chooser {
  /** What choosing asks for, and what came of it. */
  readonly filler: Filler;
  /** Put the reader where the choice is made and answered. */
  readonly land: () => void;
}

/** What it is asked through: whatever the screen holds now. */
type Holding = () => Chooser | undefined;

/** Hold the choice for everything drawn beneath. */
export function holdChooser(holding: Holding): void {
  setContext(CHOOSER, holding);
}

/** The choice as held above, or nothing where nothing is. */
export function chooserHere(): Holding {
  return getContext<Holding | undefined>(CHOOSER) ?? (() => undefined);
}
