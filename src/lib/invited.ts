/**
 * What offering somebody an account came to, and the household as an act on
 * it left it, in lines a record can carry.
 *
 * An invitation answers with the name they sign in as, how long the offer
 * stands and what it wrote on the account, including whether the request
 * service could be held to the same limit yet; unclaimed offers withdrawn and
 * reset accounts switched off on the way past are named rather than done
 * quietly. What there is to pass on, and until when a personal link is good, is
 * told in `./passing`. A new way in also says where the person was signed out,
 * and where not. Saying what somebody may ask for, and letting a
 * request through or turning it down, answer with the household as it now
 * stands. A record of each of those acts is headed here too.
 *
 * What lemonfiber writes into a report, such as what a limit is and is not, is
 * its own and is passed through unchanged. The words around them live in
 * `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { saidOfPolicy, wordOfUnrated } from "./household";
import { stamped } from "./instant";
import { listed } from "./listed";
import { obstacleLines } from "./obstacle";
import { said } from "./said";
import type { Tending } from "./requested";
import * as m from "../paraglide/messages.js";

/** An account offered to somebody, or what offering one would make. */
export type Invited = ByKind["invitation"]["data"];

/** The household as an act on it left it. */
export type Housed = ByKind["household"]["data"];

/** What was found where an offer was going. */
type Standing = Invited["standing"];

/** Whether the request service knows about somebody. */
type Linked = Invited["linked"];

/** What was found where an offer was going, in one line. */
function standingWords(name: string, standing: Standing): string {
  switch (standing) {
    case "made":
      return m.came_invite_made({ name });
    case "waiting":
      return m.came_invite_waiting({ name });
    case "joined":
      return m.came_invite_joined({ name });
    case "reset":
      return m.came_invite_reset({ name });
    default:
      return m.came_invite_other({ name });
  }
}

/** Whether the request service knows about them, where it does not yet. */
function linkedWords(linked: Linked): string | undefined {
  switch (linked) {
    case "made":
      return undefined;
    case "not-yet":
      return m.came_invite_unlinked();
    case "not-tried":
      return m.came_invite_untried();
    default:
      return m.came_invite_link_other();
  }
}

/** What an offer or a new way in made, or would make, in one line. */
function leadWords({ name, rehearsed, standing }: Invited): string {
  if (!rehearsed) return standingWords(name, standing);
  switch (standing) {
    case "reset":
      return m.came_reissue_would({ name });
    case "made":
    case "waiting":
    case "joined":
      return m.came_invite_would({ name });
    default:
      return m.came_invite_other({ name });
  }
}

/** One place a new way in signs somebody out of, or does not. */
type SignedOut = Invited["signed_out"][number];

/** How soon a place is read: where they are still signed in, then what is not known. */
function readingPlace({ how }: SignedOut): number {
  if (how === "still-signed-in") return 0;
  return how === "signed-out" ? 2 : 1;
}

/** Where a new way in signed somebody out and where not, in the stack's words. */
function signedOutLines(report: Invited): readonly string[] {
  return [...report.signed_out]
    .sort((one, other) => readingPlace(one) - readingPlace(other))
    .map((place) => place.said);
}

/** Whether a new way in may have left somebody signed in at one place or more. */
export function maybeSignedIn(report: Invited): boolean {
  return (
    !report.rehearsed &&
    report.signed_out.some((place) => place.how !== "signed-out")
  );
}

/** What offering somebody an account came to, line by line. */
export function invitationLines(report: Invited): readonly string[] {
  const lines = [leadWords(report), ...signedOutLines(report)];
  if (!stamped(report.link_until)) {
    lines.push(m.came_invite_hours({ hours: String(report.hours) }));
  }
  const { applied } = report;
  if (applied !== undefined && applied !== null) {
    if (applied.limit !== undefined && applied.limit !== null) {
      lines.push(m.came_invite_limit({ limit: applied.limit }));
    }
    lines.push(wordOfUnrated(applied.unrated), applied.filtering);
    if (applied.requesting === "not-yet") {
      lines.push(m.came_invite_unheld());
    }
  }
  if (said(report.own_account)) {
    lines.push(m.came_invite_own_account({ host: report.own_account }));
  }
  if (report.shared_before) {
    lines.push(m.came_invite_shared_before({ name: report.name }));
  }
  const linked = linkedWords(report.linked);
  if (linked !== undefined) lines.push(linked);
  if (report.withdrawn.length > 0) {
    lines.push(m.came_invite_withdrawn({ names: listed(report.withdrawn) }));
  }
  if (report.suspended.length > 0) {
    lines.push(m.came_invite_suspended({ names: listed(report.suspended) }));
  }
  return lines;
}

/** The household as an act on it left it, line by line. */
export function householdLines(report: Housed): readonly string[] {
  const lines = [saidOfPolicy(report.policy)];
  if (report.allows !== undefined && report.allows !== null) {
    lines.push(report.allows);
  }
  lines.push(...report.noted, ...obstacleLines(report.findings));
  return lines;
}

/** What a record of something the household panels asked for is headed. */
export function titleOfTending(doing: Tending): string {
  switch (doing) {
    case "invite":
      return m.doing_invite_title();
    case "reissue":
      return m.doing_reissue_title();
    case "household-allow":
      return m.doing_allow_title();
    case "household-approve":
      return m.doing_approve_title();
    case "household-decline":
      return m.doing_decline_title();
    case "household-handoff":
      return m.doing_handoff_title();
    case "remove":
      return m.doing_remove_title();
  }
}
