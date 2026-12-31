/** Somebody else's text, with what a terminal would obey taken out of it. */

/** The character every terminal instruction starts with. */
const ESCAPE = String.raw`\u001B`;

/**
 * A whole instruction to a terminal: a colour or a cursor movement, or a title
 * or a link, which runs to its own end.
 */
const INSTRUCTION = String.raw`${ESCAPE}\[[0-?]*[ -/]*[@-~]|${ESCAPE}\][^\u0007${ESCAPE}]*(?:\u0007|${ESCAPE}\\)`;

/**
 * A character that instructs rather than draws, a tab left out: the control
 * characters, the line and paragraph separators, and what turns the direction
 * of the text after it.
 */
const OBEYED = String.raw`[\u0000-\u0008\u000A-\u001F\u007F-\u009F\u2028-\u202E\u2066-\u2069]`;

const REMOVED = new RegExp(`${INSTRUCTION}|${OBEYED}`, "gu");

/**
 * `text` as a person reads it. A service colours its own lines for a terminal,
 * and a page draws the instruction as characters nobody wrote.
 */
export function plain(text: string): string {
  return text.replaceAll(REMOVED, "");
}
