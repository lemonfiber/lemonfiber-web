/**
 * Library cleanup: drawing a plan of what nobody plays any more, removing what
 * the plan read names, and proving cleanup against the services it reads, and
 * how the asking reads.
 *
 * Three requests, each named as the command line names it. A plan is drawn,
 * kept, and named by its id. There is no bare yes: applying is the request
 * carrying that id, so what is removed is the plan the operator read, or
 * lemonfiber refuses. An apply that ends without removing anything has the
 * plan as it now stands read again, so a changed plan is shown before any
 * further yes.
 */
import type { Arguments } from "../api/acting";
import { sameDoing, type Asker, type Family } from "./asker";
import type { Came } from "./came";
import type { Cleaning, Requested, Work } from "./work";

/** Every request the cleanup panel makes. */
export const everyCleaning: readonly Cleaning[] = [
  "cleanup-plan",
  "cleanup-apply",
  "cleanup-prove",
];

/** Whether a record is of something the cleanup panel asked for. */
export function isCleaning(doing: Requested): doing is Cleaning {
  const cleaning: readonly Requested[] = everyCleaning;
  return cleaning.includes(doing);
}

/** One asking. */
export type Clean =
  /** A plan drawn and kept, with nothing removed. */
  | { readonly doing: "cleanup-plan" }
  /** The plan read, removed, by the id drawing it answered. */
  | { readonly doing: "cleanup-apply"; readonly plan: string }
  /** Cleanup proved against the services it reads. */
  | { readonly doing: "cleanup-prove" };

/** What to send for one asking. */
export function givenForClean(clean: Clean): Arguments {
  return clean.doing === "cleanup-apply" ? { id: clean.plan } : {};
}

/** How the cleanup panel's requests are asked for. */
export const cleaning: Family<Clean> = {
  owns: isCleaning,
  question: () => undefined,
  given: givenForClean,
  same: sameDoing,
};

/**
 * Whether what a piece of work came to changed what the disk screen reads of
 * cleanup. A rehearsal changed nothing.
 */
export function changedByCleaning(came: Came): boolean {
  return came.kind === "cleanup" && !came.report.rehearsed;
}

/**
 * Whether a record is of applying a plan that ended without being applied:
 * refused because the plan changed, was never drawn or is held, or failed.
 * The plan as it now stands is then read again.
 */
export function unapplied(record: Work): boolean {
  return (
    record.doing === "cleanup-apply" &&
    record.at !== "done" &&
    record.at !== "under-way"
  );
}

/**
 * Everything the cleanup panel is given to act with, and what pressing its
 * controls asks for.
 */
export type Cleaner = Asker<Clean>;
