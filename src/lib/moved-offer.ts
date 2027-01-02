/**
 * What to ask again where the stack refused a yes because what it was given
 * for has changed since: the same reading, with nothing done, so the operator
 * reads what stands now and is asked anew.
 */
import type { Arguments } from "../api/acting";
import { refusedFor } from "./refused";
import type { Work } from "./work";

/** The refusals that say an undo deletes something else than was agreed to. */
const UNDO_MOVED: readonly string[] = ["DELETES_FILES", "DELETION_MOVED"];

/** The reading to ask for again after `record`, where its yes had moved. */
export function rereadAfter(record: Work): Arguments | undefined {
  if (record.doing !== "undo") return undefined;
  if (record.at !== "declined" && record.at !== "stopped") return undefined;
  const { said, given } = record;
  if (given.dry_run === true) return undefined;
  return UNDO_MOVED.some((name) => refusedFor(said, name))
    ? { dry_run: true }
    : undefined;
}
