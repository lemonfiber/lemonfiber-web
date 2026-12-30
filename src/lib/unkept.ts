/**
 * What a backup taken by an act does not hold.
 *
 * lemonfiber copies files, so a part with none is in no backup, and where no
 * part had one, no backup was made. The act went through either way, which is
 * why its outcome says so: an operator who reads that something is backed up
 * goes by it.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Came } from "./came";
import { listed } from "./listed";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** What a backup holds nothing of. */
export interface Unkept {
  /** Whether there is a backup at all. */
  readonly made: boolean;
  /** Each part no file of which was there to copy, as lemonfiber names it. */
  readonly parts: readonly string[];
}

/** What a backup an operator asked for does not hold, or would not. */
export function unkeptByBackup(
  report: ByKind["backup"]["data"],
): Unkept | undefined {
  const { missing: parts } = report;
  return parts.length === 0 ? undefined : { made: true, parts };
}

/**
 * What the backup of a setup taken over does not hold. A setup not taken over
 * has had none made, and says so by where it stands.
 */
export function unkeptByAdopting(
  report: ByKind["adoption"]["data"],
): Unkept | undefined {
  if (report.stance !== "applied") return undefined;
  const { backed_up: path, not_backed_up: parts } = report;
  const made = path !== undefined && path !== null;
  return made && parts.length === 0 ? undefined : { made, parts };
}

/** Whether a removal went through without a backup of what it destroyed. */
export function unkeptByRemoving(
  report: ByKind["uninstall"]["data"],
): Unkept | undefined {
  const { removal } = report;
  if (removal.state !== "complete" && removal.state !== "partial") {
    return undefined;
  }
  return removal.not_backed_up ? { made: false, parts: [] } : undefined;
}

/** What the backup an act took does not hold, where one act took one. */
export function unkeptBy(came: Came): Unkept | undefined {
  if (came.kind === "adoption") return unkeptByAdopting(came.report);
  if (came.kind === "uninstall") return unkeptByRemoving(came.report);
  if (came.kind !== "backup" || came.report.rehearsed) return undefined;
  return unkeptByBackup(came.report);
}

/** That, in a sentence, or nothing where the backup holds it all. */
export function unkeptLines(unkept: Unkept | undefined): readonly string[] {
  if (unkept === undefined) return [];
  const parts = listed(unkept.parts.map((one) => verbatim(one)));
  if (unkept.made) return [m.unkept_parts({ parts })];
  return [parts === "" ? m.unkept_none() : m.unkept_none_of({ parts })];
}
