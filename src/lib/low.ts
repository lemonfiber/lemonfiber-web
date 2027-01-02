/**
 * Each disk the stack says is low: what it holds, where it is and how much is
 * free, in the stack's order.
 */
import { bytes } from "./figures";
import { verbatim } from "./terms";
import type { Stack } from "./wire";
import * as m from "../paraglide/messages.js";

/** One disk, as far as how it stands. */
export type Low = NonNullable<Stack["low"]>[number];

/** What a disk holds, as a sentence begins with it. */
function heldWord(role: Low["role"]): string {
  switch (role) {
    case "data":
      return m.low_data();
    case "services":
      return m.low_services();
    case "images":
      return m.low_images();
    default:
      return m.low_other();
  }
}

/** One disk that is low, in a sentence, with how much is free or that it was not read. */
export function lowLine({ role, at, free }: Low): string {
  const disk = { held: heldWord(role), at: verbatim(at) };
  return free === undefined || free === null
    ? m.low_unread(disk)
    : m.low_free({ ...disk, free: bytes(free) });
}
