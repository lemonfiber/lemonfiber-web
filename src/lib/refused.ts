/**
 * What lemonfiber said went wrong, and the way out it gave.
 *
 * Most refusals are one sentence. One that explains itself says what it means,
 * what it names and everything that can be done about it, and all of that is
 * carried to wherever the sentence is drawn, so no screen can show the refusal
 * and lose the remedy.
 */
import type { Problem } from "@lemonfiber/sdk-ts";
import type { Alert, Remedy } from "./wire";

/** A refusal that explained itself. */
export interface Refused {
  /** What went wrong, in one sentence. */
  readonly said: string;
  /** What it means for whoever asked. */
  readonly meaning?: string | undefined;
  /** What it names: a file, a service, the engine's own words. */
  readonly detail?: string | undefined;
  /** Everything that can be done about it, most likely first. */
  readonly remedies: readonly Remedy[];
  /** Whether lemonfiber itself wrote every way out, and no plugin any. */
  readonly own?: boolean;
}

/** What went wrong: one sentence, or a refusal with its way out. */
export type Told = string | Refused;

/** What a problem says, with whatever it explained beside its sentence. */
export function refusedBy(problem: Problem): Told {
  const { message, meaning, detail, remedies } = problem;
  if (meaning === undefined && detail === undefined && remedies === undefined) {
    return message;
  }
  return {
    said: message,
    meaning,
    detail,
    remedies: remedies ?? [],
    own: true,
  };
}

/** The one sentence of it. */
export function sentenceOf(told: Told): string {
  return typeof told === "string" ? told : told.said;
}

/** What it explained beside its sentence, where it explained anything. */
export function explainedBy(told: Told | undefined): Refused | undefined {
  return typeof told === "string" ? undefined : told;
}

/** Each remedy lemonfiber gave as a sentence alone, as the remedy it is. */
export function remediesOf(actions: readonly string[]): readonly Remedy[] {
  return actions.map((action) => ({ action }));
}

/** What an alert says beside its lead: what it means, and every way out. */
export function raisedBy(alert: Alert): Refused {
  return {
    said: alert.meaning,
    remedies: remediesOf(alert.remedies),
  };
}
