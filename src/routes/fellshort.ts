/**
 * A start that left services down, and a stack low on space, as a story stands
 * them in for a running lemonfiber.
 */
import type { Work } from "../lib/work";
import type { Stack } from "../lib/wire";
import { job, ran, stack } from "./fixture";

/** A start that ended with one service down and one still undecided. */
export const startedShort: Work = {
  id: "15",
  doing: "up",
  scoped: false,
  given: {},
  at: "done",
  job,
  came: {
    kind: "lifecycle",
    report: {
      ...ran,
      condition: "partial",
      down: [
        {
          service: "sonarr",
          name: "Sonarr",
          how: "keeps-restarting",
          because: "The disk it keeps its settings on has no room left.",
          said: [
            "[Fatal] database or disk is full",
            "[Info] Application stopped",
          ],
        },
        { service: "seerr", name: "Seerr", how: "undecided" },
      ],
    },
  },
};

/** The stack with one disk low, and one whose room could not be read. */
export const lowOnSpace: Stack = {
  ...stack,
  low: [
    {
      role: "services",
      at: "/srv/lemonfiber",
      point: "/",
      committed: 0,
      level: "critical",
      reading: { as: "live" },
      free: 734_003_200,
    },
    {
      role: "data",
      at: "/mnt/media",
      point: "/mnt/media",
      committed: 0,
      level: "unknown",
      reading: { as: "live" },
      free: null,
    },
  ],
};
