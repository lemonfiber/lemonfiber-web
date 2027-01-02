/**
 * How one person in the household gets in to their account.
 *
 * Said in the stack's own sentence, with each moment it names beneath it in the
 * reader's own calendar. What the stack does not know is said as not known.
 *
 * Three ways are offered a new way in where they are said: a one-time code with
 * no password of their own, a link that ran out, and an account that opens on
 * its name alone. The last is something to put right, and so is an account that
 * stays off after a lock.
 */
import type { Instant } from "@lemonfiber/sdk-ts/contract";
import { stamped, whenOf } from "./instant";
import { given } from "./readout";
import { said } from "./said";
import type { State } from "./state";
import type { Member } from "./wire";
import * as m from "../paraglide/messages.js";

/** When and where somebody chose their password. */
type Chosen = NonNullable<Member["chosen"]>;

/** A lock the media server put on somebody's account. */
type Locked = NonNullable<Member["locked"]>;

/** What taking somebody out does to their account where it is held. */
type TakenOut = NonNullable<Member["taken_out"]>;

/** How one person gets in, as the screen gives it. */
export interface GetsIn {
  /** How much it wants the operator. */
  readonly state: State;
  /** How they get in, in the stack's words, or that it is not known. */
  readonly lead: string;
  /** Each moment and each lock it names, in order. */
  readonly lines: readonly string[];
  /** Whether a new way in is offered beside it. */
  readonly renews: boolean;
}

/** When and where they chose their password, in a sentence. */
function chosenLine({ at, by }: Chosen): string {
  const when = whenOf(at);
  switch (by) {
    case "page":
      return m.getsin_chosen_page({ when });
    case "app":
      return m.getsin_chosen_app({ when });
    case "media-server":
      return m.getsin_chosen_media({ when });
    default:
      return m.getsin_chosen_other({ when });
  }
}

/** The lock on their account: the stack's sentence, when it began and when it ends. */
function lockLines(locked: Locked): readonly string[] {
  const { at, until, standing, said: lead } = locked;
  const began = m.getsin_locked_at({ when: whenOf(at) });
  return standing === "held"
    ? [lead, began, m.getsin_locked_until({ when: whenOf(until) })]
    : [lead, began];
}

/** Until when their link is good, or that it ran out, as the clock stands at `now`. */
function linkLine(until: Instant, now: Instant): string {
  const when = whenOf(until);
  return until > now
    ? m.getsin_link_until({ when })
    : m.getsin_link_ran_out({ when });
}

/** Each moment a person's way in names, in the order they came to pass. */
function momentLines(member: Member, now: Instant): readonly string[] {
  const { invited_at: invited, link_until: until, code_used: used } = member;
  const { chosen, tried_at: tried } = member;
  return [
    ...(stamped(invited) ? [m.getsin_invited({ when: whenOf(invited) })] : []),
    ...(stamped(until) ? [linkLine(until, now)] : []),
    ...(stamped(used) ? [m.getsin_code_used({ when: whenOf(used) })] : []),
    ...(given(chosen) ? [chosenLine(chosen)] : []),
    ...(stamped(tried) ? [m.getsin_tried({ when: whenOf(tried) })] : []),
  ];
}

/** What taking them out does to an account held elsewhere, in a sentence. */
function takenOutLine(taken: TakenOut): string {
  switch (taken) {
    case "deleted":
      return m.getsin_taken_deleted();
    case "kept":
      return m.getsin_taken_kept();
    case "not-known":
      return m.getsin_taken_unknown();
    default:
      return m.getsin_taken_other();
  }
}

/**
 * Where their account is held outside the stack: the host, whether they
 * accepted what was shared with it, and what taking them out does to it.
 */
function ownAccountLines(member: Member): readonly string[] {
  const { own_account: host, accepted, taken_out: taken } = member;
  if (!said(host)) return [];
  return [
    m.getsin_own_account({ host }),
    ...(accepted === false ? [m.getsin_own_unaccepted()] : []),
    ...(given(taken) ? [takenOutLine(taken)] : []),
  ];
}

/** Whether a person's link ran out, as the clock stands at `now`. */
function ranOut(member: Member, now: Instant): boolean {
  return stamped(member.link_until) && member.link_until <= now;
}

/** How much a person's way in, and a lock on it, wants the operator. */
function stateOf(member: Member, now: Instant): State {
  if (member.way_in === "open") return "stopped";
  if (given(member.locked) || ranOut(member, now)) return "part";
  switch (member.way_in) {
    case "password":
    case "invited":
      return "known";
    case "code":
      return "part";
    case "not-known":
    case null:
    case undefined:
    default:
      return "unknown";
  }
}

/** How one person gets in, as the clock stands at `now`. */
export function getsIn(member: Member, now: Instant): GetsIn {
  const { way_in: way, way_said: lead, locked } = member;
  return {
    state: stateOf(member, now),
    lead: said(lead) ? lead : m.getsin_unknown(),
    lines: [
      ...momentLines(member, now),
      ...(given(locked) ? lockLines(locked) : []),
      ...ownAccountLines(member),
    ],
    renews:
      !member.access.administrator &&
      (way === "code" || way === "open" || ranOut(member, now)),
  };
}
