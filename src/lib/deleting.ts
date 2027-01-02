/**
 * The files an undo has a curator delete: for which title, how many and how
 * large, and what became of them once it was asked.
 *
 * Everything held for the title goes, not only what the ask brought, and that
 * is said with the number. They are said to be gone only where the stack says
 * that none stands.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { bytes, tally } from "./figures";
import { given } from "./readout";
import * as m from "../paraglide/messages.js";

/** One title whose files an undo deletes. */
export type Deleting = NonNullable<ByKind["undo"]["data"]["deletes"]>[number];

/** What became of the files a curator was asked to delete, in a sentence. */
function becameLine(
  title: string,
  became: NonNullable<Deleting["became"]>,
): string {
  switch (became.outcome) {
    case "gone":
      return m.undo_deletes_gone({ title });
    case "kept":
      return given(became.files) && given(became.bytes)
        ? m.undo_deletes_left({
            title,
            count: tally(became.files),
            size: bytes(became.bytes),
          })
        : m.undo_deletes_left_uncounted({ title });
    case "unread":
      return m.undo_deletes_unread({ title, why: became.why });
    default:
      return m.undo_deletes_other({ title });
  }
}

/** The files one title stands to lose, in a sentence. */
function goesLine({ title, files, bytes: size, uncounted }: Deleting): string {
  if (!given(files)) {
    return m.undo_deletes_uncounted({ title, why: uncounted ?? "" }).trim();
  }
  return given(size)
    ? m.undo_deletes_sized({ title, count: tally(files), size: bytes(size) })
    : m.undo_deletes({ title, count: tally(files) });
}

/** What an undo deletes for one title, or what became of it once asked. */
export function deletingLines(deleting: Deleting): readonly string[] {
  const { became } = deleting;
  return given(became)
    ? [becameLine(deleting.title, became)]
    : [goesLine(deleting), m.undo_deletes_whole({ title: deleting.title })];
}
