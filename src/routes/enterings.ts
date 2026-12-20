/**
 * What entering a secret has asked for, as a screen is handed it.
 *
 * A screen is drawn from what it is handed, so a story and a test both hand it
 * this. The report inside the record is the one a suite stands in for a
 * running lemonfiber, in `../api/entered`.
 */
import { enteredKey, tunnelKeyName } from "../api/entered";
import type { Enterer } from "../lib/entering";
import type { Work } from "../lib/work";

/** A record of the guard's key entered, which keeps the secret's name alone. */
export const keyEntered: Work = {
  id: "91",
  doing: "settings-secret",
  scoped: false,
  given: { secret: tunnelKeyName },
  at: "done",
  job: undefined,
  came: { kind: "settings", report: enteredKey },
};

/** What pressing anything asks for, where nothing answers it. */
const nothing = (): void => undefined;

/** Nothing entered yet. */
export const enterer: Enterer = {
  work: [],
  asked: undefined,
  busy: false,
  onask: nothing,
  onleave: nothing,
  ondrop: nothing,
};
