/**
 * Who a restore brings back into the household, and what the operator can do
 * about each of them.
 *
 * Two lists, never of the same thing. Somebody `stuck` had left and could not be
 * kept out, and the media server stays stopped for it; letting exactly that
 * person back in is offered where lemonfiber says they may return. Somebody who
 * comes `back` is named where nobody could tell lemonfiber who left since the
 * backup was made; keeping exactly that person out is offered where it says they
 * may be kept out, for as long as nothing was started since.
 *
 * Each is asked for twice, one person at a time: bare it changes nothing and
 * says what would follow, and the yes carries the offer that answer gave itself.
 * What lemonfiber writes is its own and is passed through unchanged; the words
 * around it live in `messages/`.
 */
import { said } from "./said";
import * as m from "../paraglide/messages.js";

/** Somebody who left and could not be kept out. */
export interface Stuck {
  readonly name: string;
  /** Why they could not be kept out. */
  readonly why: string;
  /** Whether they can be let back in by name. */
  readonly may_return: boolean;
}

/** Somebody who comes back switched on. */
export interface Back {
  readonly name: string;
  /** Whether they administer the media server. */
  readonly administers: boolean;
  /** Whether they can be kept out before the next start. */
  readonly may_keep_out: boolean;
}

/** What a restore left to decide about the household, as its reading carries it. */
export interface Restored {
  /** Why the media server stays stopped, where it does. */
  readonly why?: string | null | undefined;
  /** What to do about that. */
  readonly remedy?: string | null | undefined;
  readonly stuck?: readonly Stuck[] | undefined;
  readonly back?: readonly Back[] | undefined;
}

/** The two requests, each about one person. */
export type Choosing = "household-let-in" | "household-keep-out";

/** One asking: bare to read what would follow, with its offer to agree. */
export interface Choose {
  readonly doing: Choosing;
  readonly name: string;
  readonly offer?: string;
}

/** What one of the two came to, or would come to. */
export interface Choice {
  readonly name: string;
  readonly choice: Choosing;
  readonly done: boolean;
  readonly said: string;
  readonly offer?: string | null | undefined;
  readonly next?: string | null | undefined;
}

/** Whether the reading leaves anything to say here. */
export function isLeftToDecide(restored: Restored | null | undefined): boolean {
  if (restored === undefined || restored === null) return false;
  const { why, stuck = [], back = [] } = restored;
  return said(why) || stuck.length > 0 || back.length > 0;
}

/** Why the media server stays stopped and what to do, each a sentence of its own. */
export function shutLines({ why, remedy }: Restored): readonly string[] {
  return [why, remedy]
    .filter(said)
    .map((clause) => m.restored_clause({ clause }));
}

/** What is read before the yes about one person, or nothing where there is none to give. */
export function standingChoice(
  came: Choice | undefined,
): (Choose & { readonly offer: string; readonly said: string }) | undefined {
  if (came === undefined || came.done || !said(came.offer)) return undefined;
  const { choice: doing, name, offer } = came;
  return { doing, name, offer, said: came.said };
}

/** What a choice came to, line by line. */
export function choiceLines(came: Choice): readonly string[] {
  return [came.said, came.next].filter(said);
}

/** What the control for one person says. */
export function wordOfChoosing({ doing, name }: Choose): string {
  return doing === "household-let-in"
    ? m.action_let_in({ name })
    : m.action_keep_out({ name });
}

/** What the yes to it says. */
export function yesToChoosing({ doing, name }: Choose): string {
  return doing === "household-let-in"
    ? m.action_let_in_yes({ name })
    : m.action_keep_out_yes({ name });
}

/** What is asked above the yes. */
export function titleOfChoosing({ doing, name }: Choose): string {
  return doing === "household-let-in"
    ? m.restored_let_in_title({ name })
    : m.restored_keep_out_title({ name });
}
