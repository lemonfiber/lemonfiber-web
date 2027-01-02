/**
 * Putting right what the checks found, and how the asking reads.
 *
 * Five requests, each named as the command line names it. Seeing what can be
 * put right costs nothing, so it is asked for at once, and what comes back is
 * the offer: what each repair would do, what else it changes, and whether it
 * can be put back. Only then is anything agreed to, and the agreement names
 * the offer it was read in and the repairs chosen from it, so lemonfiber can
 * refuse to spend it on an offer that has since moved on.
 *
 * The other three change something with nothing to read first, so each is
 * asked about on this screen before it is sent: the checks that take the
 * tunnel away to prove it comes back, accepting a warning as a deliberate
 * choice, and putting back the last repair.
 *
 * A full reset to lemonfiber's own state is read first too. Asked bare it
 * reverts nothing and answers with every edit and connection it would revert,
 * and the name that reading goes by. There is no bare yes: the yes carries
 * that name, so what is lost is what was read, or lemonfiber refuses and says
 * what moved.
 *
 * The words live in `messages/`. What lemonfiber writes into an offer is its
 * own and is passed through unchanged.
 */
import type { Arguments } from "../api/acting";
import type { Asker, Family } from "./asker";
import type { Came, Offered } from "./came";
import type { Diagnosis } from "./wire";
import type { Mending, Question, Requested, Work } from "./work";
import * as m from "../paraglide/messages.js";

/** Every request the checks screen makes, in the order its controls show them. */
export const everyMending: readonly Mending[] = [
  "repair",
  "diagnose",
  "accept",
  "undo",
  "reset",
];

/** Whether a record is of something the checks screen asked for. */
export function isMending(doing: Requested): doing is Mending {
  const mending: readonly Requested[] = everyMending;
  return mending.includes(doing);
}

/** One asking, with whatever it names. */
export type Mend =
  /** What can be put right, with nothing changed. */
  | { readonly doing: "repair" }
  /** The repairs chosen from the offer they were read in. */
  | {
      readonly doing: "repair";
      readonly offer: string;
      readonly agreed: readonly string[];
    }
  /** The checks that disturb a running stack. */
  | { readonly doing: "diagnose" }
  /** Every warning one check gives, accepted together as a deliberate choice. */
  | {
      readonly doing: "accept";
      readonly check: string;
      readonly title: string;
      /** What each of those warnings says. */
      readonly warnings: readonly string[];
    }
  /** What putting the last repair back would do, with nothing put back. */
  | { readonly doing: "undo" }
  /** The last repair put back, under the offer its reading named, where it did. */
  | { readonly doing: "undo"; readonly offer: string | undefined }
  /** What a full reset would revert, with nothing reverted. */
  | { readonly doing: "reset" }
  /** Everything reverted, agreed to under the reading that named itself. */
  | { readonly doing: "reset"; readonly offer: string };

/**
 * What to send for one asking.
 *
 * Each field is one the named action's command takes. A field it has nowhere
 * to put is refused rather than dropped, so nothing else goes with it.
 */
export function givenForMend(mend: Mend): Arguments {
  switch (mend.doing) {
    case "repair":
      return "offer" in mend
        ? { confirm: true, offer: mend.offer, agreed: mend.agreed }
        : {};
    case "diagnose":
      return { disruptive: true };
    case "accept":
      return { check: mend.check };
    case "undo":
      if (!("offer" in mend)) return { dry_run: true };
      return mend.offer === undefined ? {} : { offer: mend.offer };
    case "reset":
      return "offer" in mend ? { offer: mend.offer } : {};
  }
}

/**
 * What has to be agreed before an asking is sent, or nothing where what comes
 * back is the thing to read before agreeing.
 */
export function questionOfMend(mend: Mend): Question | undefined {
  switch (mend.doing) {
    case "repair":
    case "undo":
    case "reset":
      return undefined;
    case "diagnose":
      return {
        eyebrow: m.confirm_mend_eyebrow(),
        title: m.confirm_diagnose_title(),
        prose: m.confirm_diagnose_prose(),
        yes: m.action_diagnose_yes(),
      };
    case "accept":
      return {
        eyebrow: m.confirm_mend_eyebrow(),
        title: m.confirm_accept_title({ check: mend.title }),
        prose: m.confirm_accept_prose(),
        yes: m.action_accept_yes(),
      };
  }
}

/**
 * Each check that warns and was not set aside, with what each of its warnings
 * says. A check is accepted by its name, so a yes to it is a yes to every one.
 */
export function acceptable(
  findings: Diagnosis["findings"],
): readonly Extract<Mend, { readonly doing: "accept" }>[] {
  const asking = findings.flatMap(({ check, title, verdict }) =>
    verdict.outcome === "warn" && verdict.state !== "suppressed"
      ? [{ check, title, says: verdict.summary }]
      : [],
  );
  return asking
    .filter(
      (one, at) =>
        asking.findIndex((other) => other.check === one.check) === at,
    )
    .map(({ check, title }) => ({
      doing: "accept",
      check,
      title,
      warnings: asking
        .filter((one) => one.check === check)
        .map((one) => one.says),
    }));
}

/**
 * Whether two askings are the same request, which is what a yes has to be
 * about to be a yes to it.
 */
export function sameMend(one: Mend | undefined, other: Mend): boolean {
  if (one?.doing !== other.doing) return false;
  if (one.doing === "accept" && other.doing === "accept") {
    return one.check === other.check;
  }
  return true;
}

/**
 * Whether what a piece of work came to changed what the checks would find.
 *
 * An offer changes nothing, and neither does a run of the checks, which is a
 * finding in its own right. A repair carried out, a repair put back and a
 * reset carried out do.
 */
export function changedTheChecks(came: Came): boolean {
  if (came.kind === "undo") return !came.report.rehearsed;
  if (came.kind === "reset") return came.report.confirmed;
  return came.kind === "repair" && came.report.acted;
}

/** A standing offer, and the record it came back on. */
export interface Standing {
  /** The record, which is what putting the offer away puts away. */
  readonly id: string;
  /** What the offer named itself, which the agreement names back. */
  readonly agreement: string;
  /** What could be put right. */
  readonly offered: readonly Offered[];
}

/**
 * The offer standing on the screen, where one is.
 *
 * Only the newest repair counts. An offer asked for again replaces the one
 * before it, and one that has been answered — or is being answered — is no
 * longer an offer anybody can agree to.
 */
export function standingOffer(work: readonly Work[]): Standing | undefined {
  const newest = work.find((one) => one.doing === "repair");
  if (newest?.at !== "done") return undefined;
  const came = newest.came;
  if (came.kind !== "repair" || came.report.acted) return undefined;
  if (came.report.offered.length === 0) return undefined;
  return {
    id: newest.id,
    agreement: came.report.agreement,
    offered: came.report.offered,
  };
}

/** An undo read and standing for a yes, and the record it came on. */
export interface UndoStanding {
  /** The record, which is what putting the reading away puts away. */
  readonly id: string;
  /** The name of what it would delete, which the yes carries, where it deletes. */
  readonly offer: string | undefined;
}

/**
 * The reading of putting the last repair back standing on the screen, where
 * one is: the newest one asked for, with something to put back and nothing put
 * back yet.
 */
export function standingUndo(work: readonly Work[]): UndoStanding | undefined {
  const newest = work.find((one) => one.doing === "undo");
  if (newest?.at !== "done" || newest.came.kind !== "undo") return undefined;
  const { rehearsed, reversed, offer } = newest.came.report;
  if (!rehearsed || reversed.length === 0) return undefined;
  return { id: newest.id, offer: offer ?? undefined };
}

/** A full reset read and standing for a yes, and the record it came on. */
export interface ResetStanding {
  /** The record, which is what putting the reading away puts away. */
  readonly id: string;
  /** The name the reading gave itself, which the yes carries. */
  readonly offer: string;
}

/**
 * The reading of a full reset standing on the screen, where one is: the
 * newest reset asked for, answered with what it would revert and nothing
 * reverted.
 */
export function standingReset(
  work: readonly Work[],
): ResetStanding | undefined {
  const newest = work.find((one) => one.doing === "reset");
  if (newest?.at !== "done") return undefined;
  const { came } = newest;
  if (came.kind !== "reset" || came.report.confirmed) return undefined;
  return { id: newest.id, offer: came.report.offer };
}

/** How the checks screen's requests are asked for. */
export const mending: Family<Mend> = {
  owns: isMending,
  question: questionOfMend,
  given: givenForMend,
  same: sameMend,
};

/**
 * Everything the checks screen is given to act with, and what pressing its
 * controls asks for.
 */
export interface Mender extends Asker<Mend> {
  /** The repairs chosen from the standing offer, by the check each answers. */
  readonly picked: readonly string[];
  /** What choosing a repair, or putting it back down, asks for. */
  readonly onpick: (check: string) => void;
}
