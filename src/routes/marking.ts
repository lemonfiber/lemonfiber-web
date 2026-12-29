/**
 * The mark a proof that did not hold left on a service, handed down to wherever
 * a screen lists that service.
 *
 * Held by each screen from the status it reads, and asked of by whatever draws a
 * service. Where nothing holds it, or the status could not be read, no service
 * carries one here.
 */
import { getContext, setContext } from "svelte";
import type { Reading } from "@lemonfiber/sdk-ts";
import { markOn, type Mark } from "../lib/marked";
import type { Stack } from "../lib/wire";

const MARKS = Symbol("marks");

/** The mark on one service, by its id, where it carries one. */
type Marks = (service: string) => Mark | undefined;

/** Hold the marks `status` carries, as it was last read, for everything drawn beneath. */
export function holdMarks(status: () => Reading<Stack> | undefined): void {
  const marks: Marks = (service) => {
    const read = status();
    return read?.ok === true ? markOn(read.value.marked, service) : undefined;
  };
  setContext(MARKS, marks);
}

/** The mark on each service, as held above, or none where nothing is. */
export function marksHere(): Marks {
  return getContext<Marks | undefined>(MARKS) ?? (() => undefined);
}
