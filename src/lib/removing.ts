/**
 * Taking lemonfiber's own things off this machine, and how the asking reads.
 *
 * Two requests, each named as the command line names it, and each asked for
 * twice. Forgetting, unconfirmed, removes nothing and answers with everything
 * lemonfiber keeps and where; the yes is the same request, confirmed, under
 * that listing. Where Docker does not answer, lemonfiber refuses that yes, and
 * going on all the same is a request of its own, carrying the name the listing
 * gave itself. A removal is one of four, from stopping the stack to taking
 * the media with it. Unconfirmed it removes nothing and answers with every line
 * it reaches, what it keeps and why, and a name for that listing; the yes is
 * the same removal, confirmed, carrying that name, so what is agreed to is
 * what was read. Where something is still coming down, the yes also carries
 * whether it is let finish first.
 */
import type { Arguments } from "../api/acting";
import { sameDoing, type Asker, type Family, type Stopper } from "./asker";
import { wholeStack } from "./inflight";
import type { Came } from "./came";
import { everyTier, forgetWarnings, type Tier } from "./removed";
import { explainedBy, refusedFor, type Refused } from "./refused";
import { given } from "./readout";
import type { Removing, Requested, Work } from "./work";

/** Every request the removal panel makes. */
export const everyRemoving: readonly Removing[] = ["forget", "uninstall"];

/** Whether a record is of something the removal panel asked for. */
export function isRemoving(doing: Requested): doing is Removing {
  const removing: readonly Requested[] = everyRemoving;
  return removing.includes(doing);
}

/** The removal a value names, or the one given where it names none. */
export function tierChosen(value: string, fallback: Tier): Tier {
  return everyTier.find((one) => one === value) ?? fallback;
}

/** One asking. */
export type Remove =
  /** Everything lemonfiber keeps, with nothing removed. */
  | { readonly doing: "forget" }
  /** All of it removed, agreed to under that listing. */
  | { readonly doing: "forget"; readonly confirm: true }
  /** All of it removed though Docker does not answer, agreed to by the listing's name. */
  | { readonly doing: "forget"; readonly unseen: string }
  /** What one removal would reach, with nothing removed. */
  | { readonly doing: "uninstall"; readonly tier: Tier }
  /** That removal carried out, agreed to under the listing it named. */
  | {
      readonly doing: "uninstall";
      readonly tier: Tier;
      readonly offer: string;
      readonly wait: boolean;
    };

/** What to send for one asking. */
export function givenForRemove(remove: Remove): Arguments {
  if (remove.doing === "forget") {
    if ("unseen" in remove) return { unseen: remove.unseen };
    return "confirm" in remove ? { confirm: true } : {};
  }
  if (!("offer" in remove)) return { tier: remove.tier };
  return {
    tier: remove.tier,
    confirm: true,
    offer: remove.offer,
    wait: remove.wait,
  };
}

/** How the removal panel's requests are asked for. */
export const removing: Family<Remove> = {
  owns: isRemoving,
  question: () => undefined,
  given: givenForRemove,
  same: sameDoing,
  stops: (remove) =>
    remove.doing === "uninstall" && !("offer" in remove)
      ? wholeStack
      : undefined,
};

/**
 * Whether what a piece of work came to took something off the disk, which
 * changes what the disk screen reads.
 */
export function changedTheDisk(came: Came): boolean {
  if (came.kind === "stored") return came.report.removal.state === "done";
  if (came.kind !== "uninstall") return false;
  const { state } = came.report.removal;
  return state === "complete" || state === "partial";
}

/** A listing standing for a yes, and the record it came on. */
export interface Listed {
  /** The record, which is what putting the listing away puts away. */
  readonly id: string;
}

/** A forget's listing standing for a yes. */
export interface Forgetting extends Listed {
  /** What to read before the yes, in the order it is said. */
  readonly warnings: readonly string[];
  /** Whether the yes is offered: not while lemonfiber names a running service. */
  readonly ready: boolean;
}

/**
 * The listing of what forgetting would remove, where one stands: the newest
 * forget asked for, answered with nothing removed for want of a yes.
 */
export function standingForget(work: readonly Work[]): Forgetting | undefined {
  const newest = work.find((one) => one.doing === "forget");
  if (newest?.at !== "done" || newest.came.kind !== "stored") return undefined;
  if (newest.came.report.removal.state !== "unconfirmed") return undefined;
  const { report } = newest.came;
  return {
    id: newest.id,
    warnings: forgetWarnings(report),
    ready: (report.running ?? []).length === 0,
  };
}

/** A forget refused because Docker does not answer, standing for a yes of its own. */
export interface Unseen extends Listed {
  /** The refusal, in lemonfiber's own words. */
  readonly refused: Refused;
  /** The name of the listing that was shown, which the yes carries. */
  readonly agreement: string;
}

/**
 * The question whether to forget though Docker does not answer, where one
 * stands: the newest forget was refused for that, and the listing shown before
 * it names itself. Without that name there is nothing to agree to, and what is
 * kept has to be listed again.
 */
export function standingUnseen(work: readonly Work[]): Unseen | undefined {
  const [newest, ...before] = work.filter((one) => one.doing === "forget");
  if (newest?.at !== "declined" && newest?.at !== "stopped") return undefined;
  const refused = explainedBy(newest.said);
  if (refused === undefined || !refusedFor(refused, "USE_UNKNOWN")) {
    return undefined;
  }
  const listing = before.find(
    (one) => one.at === "done" && one.came.kind === "stored",
  );
  if (listing?.at !== "done" || listing.came.kind !== "stored") {
    return undefined;
  }
  const { agreement, removal } = listing.came.report;
  return given(agreement) && removal.state === "unconfirmed"
    ? { id: newest.id, refused, agreement }
    : undefined;
}

/** A removal's listing standing for a yes. */
export interface Surveyed extends Listed {
  /** Which removal it lists. */
  readonly tier: Tier;
  /** The name the listing gave itself, which the yes carries. */
  readonly offer: string;
  /** What everything going takes up, in bytes. */
  readonly bytes: number;
}

/**
 * The listing of what a removal would reach, where one stands: the newest
 * removal asked for, answered with nothing removed.
 */
export function standingRemoval(work: readonly Work[]): Surveyed | undefined {
  const newest = work.find((one) => one.doing === "uninstall");
  if (newest?.at !== "done" || newest.came.kind !== "uninstall") {
    return undefined;
  }
  const { manifest, removal } = newest.came.report;
  if (removal.state !== "surveyed") return undefined;
  return {
    id: newest.id,
    tier: manifest.tier,
    offer: manifest.agreement,
    bytes: manifest.bytes,
  };
}

/**
 * Everything the removal panel is given to act with, and what pressing its
 * controls asks for.
 */
export type Remover = Asker<Remove> & Stopper;
