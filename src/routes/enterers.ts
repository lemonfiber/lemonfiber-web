/**
 * What entering a secret a service waits for asks for, handed down to every
 * record that names such a service.
 *
 * Held by the screen that can ask, and asked of by whatever draws a record.
 * Where nothing holds it, a record names the secret and offers no box for it.
 */
import { getContext, setContext } from "svelte";
import type { Enterer } from "../lib/entering";

const ENTERER = Symbol("enterer");

/** What it is asked through: whatever the screen holds now. */
type Holding = () => Enterer | undefined;

/** Hold what entering a secret asks for, for everything drawn beneath. */
export function holdEnterer(holding: Holding): void {
  setContext(ENTERER, holding);
}

/** What entering a secret asks for, as held above, or nothing where nothing is. */
export function entererHere(): Holding {
  return getContext<Holding | undefined>(ENTERER) ?? (() => undefined);
}
