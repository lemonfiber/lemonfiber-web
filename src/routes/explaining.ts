/**
 * Explaining as the console hands it to every line it draws: how a line is
 * drawn, and what its terms are explained from.
 */
import { handLines } from "../components/lines";
import Said from "../components/Said.svelte";
import { Explained, handExplained } from "../lib/explained.svelte";

/** Hand explaining to everything the console draws, and keep it. */
export function explaining(): Explained {
  handLines(Said);
  return handExplained(new Explained());
}
