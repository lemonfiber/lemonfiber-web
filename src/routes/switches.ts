/** A switch to other forms, as the console is handed it before the yes. */
import type { Work } from "../lib/work";
import { chosenForm, job, ran } from "./fixture";

/** A switch to the same forms, rehearsed: what it stops, standing for a yes. */
export const switchOffered: Work = {
  id: "8",
  doing: "switch",
  scoped: true,
  given: { forms: [chosenForm], dry_run: true },
  at: "done",
  job,
  came: {
    kind: "lifecycle",
    report: {
      ...ran,
      action: "switch",
      plan: { ...ran.plan, forms: [chosenForm] },
      rehearsed: true,
      services: [],
      switched: { kept: [], started: [], stopped: ["gluetun"] },
    },
  },
};
