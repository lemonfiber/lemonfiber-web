/**
 * Each grant of a credential an act ends, or would end, in lines a reader can
 * carry: the credential, whose it is, a service's or the operator's own, and
 * the plugin that held it, and where the plugin may still hold the credential,
 * that rotating it at the terminal takes the copy back.
 *
 * What lemonfiber writes into a report is its own and is passed through
 * unchanged, the command that rotates the credential among it. The words around
 * it live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { carried, type Called } from "./whose";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** A removal of a plugin, which names each grant it ends. */
type Removal = NonNullable<ByKind["plugins"]["data"]["removal"]>;

/** One grant an act ends. */
export type Ended = NonNullable<Removal["ended"]>[number];

/**
 * Each grant of `ended`, line by line, said in the tense `done` calls for, the
 * operator's own as theirs by what `called` names it.
 */
export function endedLines(
  ended: readonly Ended[] | null | undefined,
  done: boolean,
  called: Called,
): readonly string[] {
  return (ended ?? []).flatMap((one) => {
    const { grant } = one;
    const named = { plugin: grant.plugin, carried: carried(grant, called) };
    const lines = [done ? m.came_grant_ends(named) : m.grant_would_end(named)];
    if (one.held) {
      lines.push(
        m.grant_held({ plugin: grant.plugin, rotate: verbatim(one.rotate) }),
      );
    }
    return lines;
  });
}
