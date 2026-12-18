/**
 * What the cleanup panel has asked for, as a screen is handed it.
 *
 * A screen is drawn from what it is handed, so a story and a test both hand it
 * this. The reports inside each record are the ones a suite stands in for a
 * running lemonfiber, in `../api/cleanups`.
 */
import { applied, drawn, nothing } from "../api/cleanups";
import type { Cleaner } from "../lib/cleaning";
import type { Work } from "../lib/work";

export {
  applied,
  awaiting,
  busy,
  changed,
  drawn,
  held,
  nothing,
  unconfigured,
} from "../api/cleanups";

/** A record of a plan drawn that matched nothing. */
export const drewNothing: Work = {
  id: "96",
  doing: "cleanup-plan",
  scoped: false,
  given: {},
  at: "done",
  job: "6162636465666768",
  came: { kind: "cleanup", report: nothing },
};

/** A record of the plan read, applied. */
export const appliedRecord: Work = {
  id: "97",
  doing: "cleanup-apply",
  scoped: false,
  given: { id: drawn.id },
  at: "done",
  job: "6162636465666769",
  came: { kind: "cleanup", report: applied },
};

/** What pressing anything asks for, where nothing answers it. */
const nothingAnswers = (): void => undefined;

/** Nothing asked about cleanup yet. */
export const cleaner: Cleaner = {
  work: [],
  asked: undefined,
  busy: false,
  onask: nothingAnswers,
  onleave: nothingAnswers,
  ondrop: nothingAnswers,
};
