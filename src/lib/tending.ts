/**
 * The operator's acts on the household, and how the asking reads.
 *
 * Seven requests, each named as the command line names it. Offering somebody
 * an account is asked for twice: unconfirmed it makes nothing and answers with
 * the invitation it would make, and the yes is the same offer, confirmed, on
 * the terms that were read. Giving somebody a new way in takes the password they
 * have off; where a device of theirs is lost it is read first, place by place,
 * since that signs everybody out where the household asks for titles. Saying what somebody, or the whole house, may ask for is
 * made at once and answered with the household as it now stands, and so is
 * letting a request through or turning it down, which needs a reason.
 *
 * Taking somebody out is read first too. Asked bare it removes nobody and
 * answers with what it would take: their accounts, how many of their requests
 * would be destroyed, and what becomes of their watch history. There is no
 * bare yes: the yes carries the name that reading gave itself, so what goes
 * is what was read, or lemonfiber refuses and says what moved.
 *
 * The words live in `messages/`. What lemonfiber writes into a report is its
 * own and is passed through unchanged.
 */
import type { Arguments } from "../api/acting";
import { sameDoing, type Asker, type Family } from "./asker";
import type { Came } from "./came";
import type { Handoff } from "./handoff";
import { everyPolicy } from "./household";
import { linesTyped } from "./upkeep";
import type { Policy } from "./wire";
import type { Requested, Tending, Work } from "./work";

/** Every request the household panel makes. */
export const everyTending: readonly Tending[] = [
  "invite",
  "reissue",
  "household-allow",
  "household-approve",
  "household-decline",
  "household-handoff",
  "remove",
];

/** Whether a record is of something the household panel asked for. */
export function isTending(doing: Requested): doing is Tending {
  const tending: readonly Requested[] = everyTending;
  return tending.includes(doing);
}

/** What an offered account lets somebody watch. */
export interface Terms {
  /** The highest rating they may watch, where there is a limit. */
  readonly ageLimit: number | undefined;
  /** Whether what nothing has rated is held back from them. */
  readonly holdUnrated: boolean;
}

/** What somebody, or the whole house, may ask for. */
export interface Limits {
  /** Whose limits, or nobody's in particular for the whole house. */
  readonly name: string | undefined;
  /** What happens to what they ask for. */
  readonly policy: Policy;
  /** How many requests a period allows, where a limit applies. */
  readonly quota:
    { readonly requests: number; readonly days: number } | undefined;
}

/**
 * The terms an offer is made on, as typed, or nothing where the age typed is
 * not one. Nothing typed is no limit, and with no limit nothing is said about
 * what has no rating.
 */
export function termsTyped(
  age: string,
  holdUnrated: boolean,
): Terms | undefined {
  if (age.trim() === "") return { ageLimit: undefined, holdUnrated };
  const ageLimit = linesTyped(age);
  return ageLimit === undefined ? undefined : { ageLimit, holdUnrated };
}

/** An offer as typed, or nothing where it names nobody or its terms are not whole. */
export function offerTyped(
  name: string,
  terms: Terms | undefined,
  withCode: boolean,
): Extract<Tend, { doing: "invite" }> | undefined {
  const named = name.trim();
  if (named === "" || terms === undefined) return undefined;
  return { doing: "invite", name: named, terms, withCode };
}

/** The policy a value names, or the one given where it names none. */
export function policyChosen(
  value: string | null | undefined,
  fallback: Policy,
): Policy {
  return everyPolicy.find((one) => one === value) ?? fallback;
}

/**
 * A limit as typed, or nothing where it is not one.
 *
 * The two numbers go together or not at all: half a limit is a figure over no
 * period, or a period with no figure, and lemonfiber refuses it. Neither typed
 * is a choice of policy that names no limit.
 */
export function quotaTyped(
  requests: string,
  days: string,
): { readonly quota: Limits["quota"] } | undefined {
  if (requests.trim() === "" && days.trim() === "") return { quota: undefined };
  const counted = linesTyped(requests);
  const lasting = linesTyped(days);
  if (counted === undefined || lasting === undefined) return undefined;
  return { quota: { requests: counted, days: lasting } };
}

/** A new way in for one person, as it is asked for. */
export interface Renewal {
  /** Who gets it. */
  readonly name: string;
  /** Whether a one-time code is asked for as well. */
  readonly withCode: boolean;
  /** Whether a device of theirs is lost, which signs out more. */
  readonly lost: boolean;
}

/** One asking, with whatever it names. */
export type Tend =
  /** What offering somebody an account would make, with nothing made. */
  | {
      readonly doing: "invite";
      readonly name: string;
      readonly terms: Terms;
      readonly withCode: boolean;
    }
  /** The account offered, on the terms that were read. */
  | {
      readonly doing: "invite";
      readonly name: string;
      readonly terms: Terms;
      readonly withCode: boolean;
      readonly confirm: true;
    }
  /** A new way in for somebody, or what one would come to where a device is lost. */
  | ({ readonly doing: "reissue"; readonly confirm?: true } & Renewal)
  /** What somebody, or the whole house, may ask for. */
  | { readonly doing: "household-allow"; readonly limits: Limits }
  /** One request let through. */
  | {
      readonly doing: "household-approve";
      readonly request: string;
      readonly title: string;
    }
  /** One request turned down, and why. */
  | {
      readonly doing: "household-decline";
      readonly request: string;
      readonly title: string;
      readonly reason: string;
    }
  /** A code for one person's device, or how far their sign-in has got. */
  | { readonly doing: "household-handoff"; readonly name: string }
  /** What taking somebody out would cost, with nobody removed. */
  | { readonly doing: "remove"; readonly name: string }
  /** Somebody taken out, agreed to under the reading that named itself. */
  | { readonly doing: "remove"; readonly name: string; readonly offer: string };

/** What an offer's terms send. */
function termsGiven(terms: Terms): Arguments {
  if (terms.ageLimit === undefined) return {};
  return {
    age_limit: terms.ageLimit,
    unrated: terms.holdUnrated ? "block" : "allow",
  };
}

/** What asking for a one-time code sends. */
function codeGiven(withCode: boolean): Arguments {
  return withCode ? { with_code: true } : {};
}

/** What a limit sends. */
function limitsGiven(limits: Limits): Arguments {
  const named = limits.name === undefined ? {} : { name: limits.name };
  const quota =
    limits.quota === undefined
      ? {}
      : { requests: limits.quota.requests, days: limits.quota.days };
  return { ...named, policy: limits.policy, ...quota };
}

/** What to send for one asking. */
export function givenForTend(tend: Tend): Arguments {
  switch (tend.doing) {
    case "invite":
      return {
        name: tend.name,
        ...termsGiven(tend.terms),
        ...codeGiven(tend.withCode),
        ...("confirm" in tend ? { confirm: true } : {}),
      };
    case "reissue":
      return {
        name: tend.name,
        ...codeGiven(tend.withCode),
        ...(tend.lost ? { lost: true } : {}),
        ...(tend.confirm === true ? { confirm: true } : {}),
      };
    case "household-allow":
      return limitsGiven(tend.limits);
    case "household-approve":
      return { request: tend.request };
    case "household-decline":
      return { request: tend.request, reason: tend.reason };
    case "household-handoff":
      return { name: tend.name };
    case "remove":
      return "offer" in tend
        ? { name: tend.name, offer: tend.offer }
        : { name: tend.name };
  }
}

/** How the household panel's requests are asked for. */
export const tending: Family<Tend> = {
  owns: isTending,
  question: () => undefined,
  given: givenForTend,
  same: sameDoing,
};

/**
 * Whether what a piece of work came to changed the household, which is what
 * the requests screen draws.
 */
export function changedTheHousehold(came: Came): boolean {
  if (came.kind === "household") return true;
  if (came.kind === "removal") return came.report.confirmed;
  return came.kind === "invitation" && !came.report.rehearsed;
}

/**
 * Whether a new way in ended without an answer that says what it changed. One
 * refused after a lost device can have switched the account off all the same, so
 * the household is read again.
 */
export function leftTheHouseholdUnsure(work: Work): boolean {
  return (
    work.doing === "reissue" && work.at !== "done" && work.at !== "under-way"
  );
}

/** An account described and not yet offered, and the record it came on. */
export interface Described {
  /** The record, which is what putting the description away puts away. */
  readonly id: string;
  /** Who it is for. */
  readonly name: string;
  /** The terms it was read on, which the yes sends again. */
  readonly terms: Terms;
  /** Whether a one-time code was asked for with it. */
  readonly withCode: boolean;
}

/**
 * The invitation described on the screen, where one is.
 *
 * Only the newest offer counts, and only one that made nothing.
 */
export function standingInvitation(
  work: readonly Work[],
): Described | undefined {
  const newest = work.find((one) => one.doing === "invite");
  if (newest?.at !== "done") return undefined;
  const { came, given } = newest;
  if (came.kind !== "invitation" || !came.report.rehearsed) return undefined;
  const ageLimit = given.age_limit;
  return {
    id: newest.id,
    name: came.report.name,
    terms: { ageLimit, holdUnrated: given.unrated !== "allow" },
    withCode: given.with_code === true,
  };
}

/** A new way in after a lost device, read and standing for a yes. */
export interface Renewing extends Renewal {
  /** The record, which is what putting the reading away puts away. */
  readonly id: string;
}

/**
 * The reading of a new way in standing on the screen, where one is: the newest
 * one asked for, answered with where the person would be signed out and nothing
 * changed.
 */
export function standingRenewal(work: readonly Work[]): Renewing | undefined {
  const newest = work.find((one) => one.doing === "reissue");
  if (newest?.at !== "done" || newest.came.kind !== "invitation") {
    return undefined;
  }
  const { report } = newest.came;
  if (!report.rehearsed) return undefined;
  return {
    id: newest.id,
    name: report.name,
    withCode: newest.given.with_code === true,
    lost: true,
  };
}

/** Somebody's removal read and standing for a yes, and the record it came on. */
export interface Departing {
  /** The record, which is what putting the reading away puts away. */
  readonly id: string;
  /** Who it is about, as the media server spells them. */
  readonly name: string;
  /** The name the reading gave itself, which the yes carries. */
  readonly offer: string;
}

/**
 * The reading of a removal standing on the screen, where one is: the newest
 * removal asked for, answered with what it would take and nobody removed.
 */
export function standingRemoval(work: readonly Work[]): Departing | undefined {
  const newest = work.find((one) => one.doing === "remove");
  if (newest?.at !== "done") return undefined;
  const { came } = newest;
  if (came.kind !== "removal" || came.report.confirmed) return undefined;
  return { id: newest.id, name: came.report.name, offer: came.report.offer };
}

/**
 * The newest hand-off answered for one person, where one has been: what the
 * panel draws their code and steps from.
 */
export function standingHandoff(
  work: readonly Work[],
  name: string,
): Handoff | undefined {
  for (const one of work) {
    if (one.doing !== "household-handoff" || one.given.name !== name) continue;
    if (one.at !== "done" || one.came.kind !== "handoff") return undefined;
    return one.came.report;
  }
  return undefined;
}

/**
 * Everything the household panel is given to act with, and what pressing its
 * controls asks for.
 */
export type Tender = Asker<Tend>;
