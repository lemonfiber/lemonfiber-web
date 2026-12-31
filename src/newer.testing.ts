/**
 * The contract's own example answers with one word of a closed set at a time
 * replaced by one this console was not built with, and what a text makes of it.
 */
import {
  EXAMPLES,
  NEWER,
  withNewer,
  type ClosedWord,
} from "@lemonfiber/sdk-ts/examples";

/** One kind's data, in place of what its example holds. */
export interface Newer {
  readonly kind: string;
  readonly data: unknown;
}

/** How a sentence says that this page has no word for something. */
const NO_WORD =
  /no words? for|(?:has|have) (?:a word|words) for|does not know|not a [a-z]+ this page knows|has to be updated/gi;

/** The new word itself, where it is shown as it came. */
const NEW_WORD = new RegExp(NEWER, "g");

/** How often a text says that this page has no word for something, or shows it as it came. */
export const confessions = (text: string): number =>
  [...text.matchAll(NO_WORD), ...text.matchAll(NEW_WORD)].length;

/** What a value read as text says where nothing was meant to be said. */
export const slips = (text: string): number =>
  [...text.matchAll(/undefined|\[object|NaN/g)].length;

/** The one word in the contract's answers of `kind`, once for each place it can stand. */
export function wordsOf(kind: string): readonly ClosedWord[] {
  const seen = new Map<string, ClosedWord>();
  for (const word of EXAMPLES[kind]?.closed ?? []) {
    const at = nameOf(word);
    if (!seen.has(at)) seen.set(at, word);
  }
  return [...seen.values()];
}

/** A place by the set it is of and the fields it stands under, whatever the entry. */
export const nameOf = ({ of, at }: ClosedWord): string =>
  `${of} at ${at.filter((step) => typeof step === "string").join(".")}`;

/** What `kind` answers with the word at `word` one this console was not built with. */
export const newerOf = (kind: string, word: ClosedWord): Newer => ({
  kind,
  data: withNewer(EXAMPLES[kind]?.answer.data, word),
});
