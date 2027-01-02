/**
 * Each service a start, a restart or a switch brought up that did not stay up:
 * how it was seen not to, what the disk it keeps its files on says of it, and
 * the last lines it wrote. Both are the stack's words, passed on as they came.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { said } from "./said";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** One service that did not stay up. */
export type Down = NonNullable<ByKind["lifecycle"]["data"]["down"]>[number];

/** How one service was seen not to stay up, in a sentence. */
function fellLine({ name, how }: Down): string {
  switch (how) {
    case "keeps-restarting":
      return m.came_down_restarting({ name });
    case "stopped":
      return m.came_down_stopped({ name });
    case "undecided":
      return m.came_down_undecided({ name });
    default:
      return m.came_down_other({ name });
  }
}

/** The last lines a service wrote, under a line naming it, or nothing where none came. */
export function wroteLines(
  name: string,
  wrote: readonly string[] | undefined,
): readonly string[] {
  if (wrote === undefined || wrote.length === 0) return [];
  return [m.came_wrote({ name }), ...wrote.map(verbatim)];
}

/** Each service that did not stay up, line by line. */
export function fallenLines(
  down: readonly Down[] | undefined,
): readonly string[] {
  return (down ?? []).flatMap((one) => [
    fellLine(one),
    ...(said(one.because) ? [one.because] : []),
    ...wroteLines(one.name, one.said),
  ]);
}
