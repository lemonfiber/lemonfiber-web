/**
 * What a job says while it runs, handed down to wherever its record is drawn.
 *
 * Held by the screen that listens to the stream, and asked of by whatever draws
 * a record. Where nothing holds it, as in a story, a record says nothing more
 * than it did.
 */
import { getContext, setContext } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import type { Called } from "../lib/whose";
import { leftBy, type Left } from "../lib/aftermath";
import { linesOf } from "../lib/came";
import type { Work } from "../lib/work";
import * as m from "../paraglide/messages.js";

/** What a job said so far, one line each, by the name it was given. */
export type Telling = (job: string) => readonly string[];

const TELLING = Symbol("telling");

/** `stream`, with what each job says on it held for every record drawn beneath. */
export function heardBeneath<T extends { readonly telling: Telling }>(
  stream: T,
): T {
  setContext(TELLING, stream.telling);
  return stream;
}

/** What each job says, as held above, or nothing where nothing is. */
export function tellingHere(): Telling {
  return getContext<Telling | undefined>(TELLING) ?? (() => []);
}

/** The lines a record is drawn with, the name they are read out under, and what it leaves. */
interface Beside {
  readonly named: string;
  readonly said: readonly string[];
  readonly left?: readonly Left[] | undefined;
}

/**
 * What stands beside `work`: what it came to once it is done, and what it says
 * while it runs, where it has said anything.
 */
export function besideOf(
  work: Work,
  telling: Telling,
  called?: Called,
): Beside | undefined {
  if (work.at === "done") {
    return {
      named: m.came_heading(),
      said: linesOf(work.came, called),
      left: leftBy(work.came),
    };
  }
  const said = work.at === "under-way" ? telling(work.job) : [];
  return said.length === 0 ? undefined : { named: m.telling_heading(), said };
}

/** What each job says as a component's context holds it, for one mounted on its own. */
export function tellingIn(telling: Telling): Map<symbol, Telling> {
  return new SvelteMap([[TELLING, telling]]);
}
