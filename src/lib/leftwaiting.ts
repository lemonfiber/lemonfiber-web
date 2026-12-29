/**
 * The secrets a piece of work left a service waiting for, which can be entered
 * where its record stands.
 *
 * A start or a switch names every service held back, and so does an install or
 * an update of a plugin that was written. A reading of either holds nothing back
 * yet: the service is not on this machine.
 */
import { changedByEntering } from "./entering";
import { secretsWanted, type Waiting } from "./waiting";
import type { Work } from "./work";

/** Every service `work` left held back. */
function leftBy(work: Work): readonly Waiting[] {
  if (work.at !== "done") return [];
  const { came } = work;
  if (came.kind === "lifecycle") return came.report.waiting ?? [];
  if (came.kind !== "plugins") return [];
  const written = came.report.install ?? came.report.update?.install;
  return written?.recorded === true ? written.waiting : [];
}

/** Whether `work` gave `secret` the value a service waited for. */
function isEntered(work: Work, secret: string): boolean {
  return (
    work.at === "done" &&
    work.given.secret === secret &&
    changedByEntering(work.came)
  );
}

/** Each secret `work` left a service waiting for, once, without those `entered` since. */
export function secretsLeft(
  work: Work,
  entered: readonly Work[],
): readonly string[] {
  return [...new Set(leftBy(work).flatMap(secretsWanted))].filter(
    (secret) => !entered.some((one) => isEntered(one, secret)),
  );
}
