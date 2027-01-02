/**
 * Explaining as the console hands it to every line it draws: how a line is
 * drawn, what its terms are explained from, and what else a refusal holds.
 */
import { handLines } from "../components/lines";
import { handWhole } from "../components/whole";
import Said from "../components/Said.svelte";
import { Explained, handExplained } from "../lib/explained.svelte";
import { besideRefusal } from "../lib/refusal-whole";

/** Hand explaining to everything the console draws, and keep it. */
export function explaining(): Explained {
  handLines(Said);
  handWhole(besideRefusal);
  return handExplained(new Explained());
}
