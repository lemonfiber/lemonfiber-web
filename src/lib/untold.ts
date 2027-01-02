/**
 * What a member reads where something did not work: lemonfiber's own sentence
 * where it gave one, and otherwise the console's, asking them to tell whoever
 * runs the house.
 */

import { saidNo, type Answer } from "../api/member";
import { m } from "../paraglide/messages.js";

/** What went wrong, and that whoever runs the house is theirs to tell. */
export function askingToTell(said: string): string {
  return m.member_ask_to_tell({ said });
}

/** Why an answer holds nothing to show: in lemonfiber's words, or in `otherwise`. */
export function whyNothing(
  answer: Answer<unknown> | undefined,
  otherwise: string,
): string {
  return saidNo(answer) ?? askingToTell(otherwise);
}
