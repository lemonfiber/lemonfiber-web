/**
 * What setup handed to this machine to run in the background, as it says once it
 * is written: bringing the stack back when the machine starts, and keeping watch.
 *
 * Setup is written whether or not either could be installed or taken off, so one
 * that could not is something left to do, with why, and never a failure of setup.
 * One that is not installed says what does not happen without it.
 */
import { wordOfHosting } from "./removed";
import { said } from "./said";
import { titleOfStep, type Wizard } from "./wizard";
import * as m from "../paraglide/messages.js";

/** One of the two, with where it stands. */
export type Background = Wizard["background"][number];

/** What one of the two is called, as the question that asked it is. */
function nameOf({ name }: Background): string {
  return name === "boot" ? titleOfStep("autostart") : titleOfStep("watch");
}

/** What one of the two is, and where it stands, in one line. */
export function backgroundLine(one: Background): string {
  return m.hosting_command({
    name: nameOf(one),
    standing: wordOfHosting(one.standing),
  });
}

/** What one of the two leaves to do, where the answer given could not be carried out. */
export interface Unmet {
  /** That it could not, and that setup itself is done. */
  readonly said: string;
  /** Why, in lemonfiber's own words. */
  readonly why: string;
}

/** What is left to do about one of the two, where the answer could not be carried out. */
export function unmetOf(one: Background): Unmet | undefined {
  const { why, wanted } = one;
  if (!said(why)) return undefined;
  return wanted
    ? { said: m.wizard_background_left(), why }
    : { said: m.wizard_background_stayed(), why };
}

/** The command that installs one of the two, where it is not installed or a yes to it could not be carried out. */
export function installingOf(one: Background): string | undefined {
  const { why, wanted, lacking, command } = one;
  return said(lacking) || (wanted && said(why)) ? command : undefined;
}

/** What does not happen while one of the two is not installed, where it is not. */
export function lackingOf(one: Background): string | undefined {
  return said(one.lacking) ? one.lacking : undefined;
}
