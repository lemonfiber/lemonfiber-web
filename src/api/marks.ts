/**
 * The marks a suite stands in for a running lemonfiber's status read: a
 * service left running after a proof it owed did not hold, one stopped again,
 * and one stopped again that no longer has a container to be listed by, each
 * as the operator reads it and as any other credential does.
 */
import type { Mark } from "../lib/marked";

/** Sonarr, left running because it could not be stopped again. */
export const leftRunning: Mark = {
  service: "sonarr",
  stands: {
    is: "running",
    because: "Its container did not stop within 30 seconds.",
  },
  proofs: [
    {
      proof: "series-lookup",
      establishes: "Looking a series up answers with the series asked for.",
      of: "sonarr",
      came_to: { outcome: "failed", faults: ["It answered with no series."] },
    },
  ],
};

/** Prowlarr, stopped again. */
export const stoppedAgain: Mark = {
  service: "prowlarr",
  stands: { is: "stopped" },
  proofs: [
    {
      proof: "indexer-search",
      establishes: "A search reaches every indexer it lists.",
      of: "prowlarr",
      came_to: { outcome: "unproven", why: "The indexer did not answer." },
    },
  ],
};

/** A service a plugin placed, stopped again, with no container left to list. */
export const stoppedUnlisted: Mark = {
  service: "subnzb",
  stands: { is: "stopped" },
  proofs: [
    {
      proof: "subtitle-search",
      establishes: "A search for subtitles answers in the shape asked for.",
      of: "subnzb",
      came_to: { outcome: "failed", faults: ["No answer."] },
    },
  ],
};

/** A mark as every credential but the operator's reads it: no proof and no reason. */
export function withheld(mark: Mark): Mark {
  return {
    service: mark.service,
    stands: mark.stands.is === "running" ? { is: "running" } : mark.stands,
  };
}
