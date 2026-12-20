/**
 * Entering a secret a service is held back waiting for, and how the asking
 * reads.
 *
 * One request, named as the endpoint names it, sent once: the secret and the
 * value typed for it, in the request's body alone. It is not rehearsed first,
 * since a rehearsal would keep the value here until the yes. The value is not
 * kept by the record of the request nor anywhere else here, so it reaches
 * lemonfiber and goes no further; only a secret that holds no value and that a
 * service waits for is taken, so nothing working is replaced.
 */
import type { Arguments } from "../api/acting";
import { sameDoing, type Asker, type Family } from "./asker";
import type { Came } from "./came";
import type { Entering, Requested } from "./requested";

/** Every request a list of the services held back makes. */
export const everyEntering: readonly Entering[] = ["settings-secret"];

/** Whether a record is of a secret entered. */
export function isEntering(doing: Requested): doing is Entering {
  const entering: readonly Requested[] = everyEntering;
  return entering.includes(doing);
}

/** One secret, and the value typed for it. */
export interface Enter {
  readonly doing: Entering;
  /** The secret, as the settings read and a service held back name it. */
  readonly secret: string;
  /** What was typed for it. */
  readonly value: string;
}

/** What to send for one asking. */
export function givenForEnter(enter: Enter): Arguments {
  return { secret: enter.secret, value: enter.value };
}

/** How a secret is asked to be entered. */
export const entering: Family<Enter> = {
  owns: isEntering,
  question: () => undefined,
  given: givenForEnter,
  same: sameDoing,
};

/**
 * Whether what a piece of work came to gave a service a secret it waited for,
 * which changes every list of the services held back.
 */
export function changedByEntering(came: Came): boolean {
  return came.kind === "settings" && came.report.entered?.held === true;
}

/**
 * Everything a list of the services held back is given to enter a secret
 * with, and what pressing its control asks for.
 */
export type Enterer = Asker<Enter>;
