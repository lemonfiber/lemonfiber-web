/**
 * The backups that stay on this machine where something else is taken off it,
 * in lines a reader can carry: where they lie and what they come to, that they
 * hold credentials, how one is put back on a new install, and how they go for
 * good.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { bytes, tally } from "./figures";
import { stamped, whenOf } from "./instant";
import { posixNote, quoted } from "./machine";
import { said } from "./said";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** The backups on this machine, as a reading of them says they lie. */
export type Backups = NonNullable<
  ByKind["uninstall"]["data"]["manifest"]["backups"]
>;

/** One archive a new install leaves when it prunes its own. */
type Marked = Backups["marked"][number];

/** One archive a new install leaves, with when it was made where that is known. */
function markedLine({ name, made }: Marked): string {
  const at: number | null | undefined = made;
  return stamped(at)
    ? m.staying_marked({ name: verbatim(name), when: whenOf(at) })
    : m.staying_marked_undated({ name: verbatim(name) });
}

/** How this machine is given back from the newest one, where there is one. */
function restoringLines(backups: Backups): readonly string[] {
  const { newest, newest_made: made } = backups;
  if (!said(newest)) return [];
  const lines: string[] = [
    m.staying_restore({
      command: verbatim(`lemonfiber restore ${quoted(newest)}`),
    }),
  ];
  lines.push(...posixNote([newest]));
  if (stamped(made)) lines.push(m.staying_newest({ when: whenOf(made) }));
  return lines;
}

/** That only backups are left here, with where and how many, or nothing where more is. */
export function onlyLines(
  backups: Backups | null | undefined,
): readonly string[] {
  if (backups?.alone !== true) return [];
  const { at, archives, bytes: size } = backups;
  return [
    m.staying_alone({
      at: verbatim(at),
      count: tally(archives),
      size: bytes(size),
    }),
  ];
}

/** What stays, line by line, or nothing where no backup does. */
export function stayingLines(
  backups: Backups | null | undefined,
): readonly string[] {
  if (backups === undefined || backups === null) return [];
  const { at, archives, bytes: size } = backups;
  return [
    m.staying_at({
      at: verbatim(at),
      count: tally(archives),
      size: bytes(size),
    }),
    ...restoringLines(backups),
    ...backups.marked.map(markedLine),
    m.staying_by_hand({ by_hand: verbatim(backups.by_hand) }),
  ];
}
