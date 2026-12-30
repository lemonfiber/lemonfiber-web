/**
 * What a full reset to lemonfiber's own state answers with, as a suite stands
 * it in for a running lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { Reset } from "../lib/reverted";

/** The name the reading of a full reset goes by. */
export const resetOffer = "reset:5e1a";

/** The two guards a reset would move onto their plugins, one of which it cannot. */
const guards: NonNullable<Reset["guards"]> = [
  { plugin: "lf-guard-tls", service: "guard", taken: false },
  {
    plugin: "lf-guard-dns",
    service: "resolver",
    taken: false,
    why: "The plugin is not installed.",
  },
];

/** What a full reset would revert, with nothing reverted. */
export const wouldReset: Reset = {
  confirmed: false,
  rehearsed: false,
  offer: resetOffer,
  reverted: [
    {
      path: "compose.override.yml",
      diff: "- PUID: 1001\n+ PUID: 1000",
    },
    { path: "sonarr/config.xml", diff: "" },
  ],
  reverted_connections: ["sonarr → prowlarr"],
  guards,
};

/** Everything reverted under that reading. */
export const wasReset: Reset = {
  ...wouldReset,
  confirmed: true,
  guards: guards.map((guard) => ({
    ...guard,
    taken: guard.why === undefined,
  })),
};
