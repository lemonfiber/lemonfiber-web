/**
 * How each connection a wiring pass attempted turned out, in lines a record can
 * carry. A seed reports its connections this way, and so does every claim a
 * first start asks and every connection a reset could not put back.
 *
 * Each way a connection can turn out that carries nothing but its name is said
 * of every connection that turned out that way at once; one that carries words
 * of its own is said on its own line, with them. A way this page has no words
 * for is said as one it has no word for, naming the connections.
 *
 * What lemonfiber or a service writes into a connection is its own and is
 * passed through unchanged. The words around it live in `messages/`.
 */
import type { Wiring } from "@lemonfiber/sdk-ts/contract";
import { listed } from "./listed";
import { said } from "./said";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** How one connection turned out, as the report names it. */
type WiredAs = Wiring["state"]["state"];

/** A way a connection can turn out that carries nothing but its name. */
type Bare = Exclude<
  WiredAs,
  | "conflicted"
  | "observed"
  | "skipped"
  | "failed"
  | "refused"
  | "unmatched"
  | "not-granted"
  | "left-off"
  | "restarted"
  | "kept"
>;

/**
 * Every way a connection can turn out that carries nothing but its name, in the
 * order they are worth reading. Each is said of every connection that turned out
 * that way at once.
 */
const everyBare: readonly Bare[] = [
  "drifted",
  "stale",
  "wired",
  "would-wire",
  "would-adopt",
  "adopted",
  "would-take-back",
  "taken-back",
  "already-wired",
  "unmanaged",
];

/** What a connection turning out each way is called, above the connections. */
const BARE_WORDS: Readonly<
  Record<Bare, (said: { connections: string }) => string>
> = {
  drifted: m.came_wiring_drifted,
  stale: m.came_wiring_stale,
  wired: m.came_wiring_wired,
  "would-wire": m.came_wiring_would,
  "would-adopt": m.came_wiring_would_adopt,
  adopted: m.came_wiring_adopted,
  "would-take-back": m.came_wiring_would_take_back,
  "taken-back": m.came_wiring_taken_back,
  "already-wired": m.came_wiring_already,
  unmanaged: m.came_wiring_unmanaged,
};

/**
 * What one connection that carries words of its own came to, or nothing where
 * it carries none. The words are lemonfiber's, or the service's, as given.
 */
function ownLine(wiring: Wiring): string | undefined {
  const { connection, state } = wiring;
  switch (state.state) {
    case "conflicted":
      return m.came_wiring_conflicted({
        connection,
        yours: state.yours ?? m.came_value_cleared(),
        ours: state.ours,
      });
    case "observed":
      return m.came_wiring_observed({ connection, reason: state.reason });
    case "skipped":
      return m.came_wiring_skipped({ connection, reason: state.reason });
    case "restarted":
      return said(state.left)
        ? m.came_wiring_restarted_left({
            connection,
            service: state.service,
            left: state.left,
          })
        : m.came_wiring_restarted({ connection, service: state.service });
    case "failed":
      return m.came_wiring_failed({ connection, detail: state.detail });
    case "refused":
      return m.came_wiring_refused({ connection, reason: state.reason });
    case "unmatched":
      return m.came_wiring_unmatched({ connection, reason: state.reason });
    case "not-granted":
      return m.came_wiring_not_granted({
        connection,
        credential: state.credential,
        cure: state.cure,
      });
    case "left-off":
      return m.came_wiring_left_off({ connection, reason: state.reason });
    case "kept":
      return m.came_wiring_kept({ connection, path: verbatim(state.path) });
    case "drifted":
    case "stale":
    case "wired":
    case "would-wire":
    case "would-adopt":
    case "adopted":
    case "would-take-back":
    case "taken-back":
    case "already-wired":
    case "unmanaged":
      return undefined;
    default:
      return undefined;
  }
}

/** Whether a connection turned out in a way this page has words for. */
function known(wiring: Wiring): boolean {
  const said: readonly string[] = everyBare;
  return said.includes(wiring.state.state) || ownLine(wiring) !== undefined;
}

/** How every connection attempted turned out, line by line. */
export function wiringLines(wirings: readonly Wiring[]): readonly string[] {
  const lines: string[] = [];
  for (const wiring of wirings) {
    if (wiring.severity.severity === "warning") {
      lines.push(
        m.came_wiring_broken({
          connection: wiring.connection,
          breakage: wiring.severity.breakage,
          remediation: wiring.severity.remediation,
        }),
      );
    }
    const own = ownLine(wiring);
    if (own !== undefined) lines.push(own);
  }
  for (const state of everyBare) {
    const connections = wirings
      .filter((wiring) => wiring.state.state === state)
      .map((wiring) => wiring.connection);
    if (connections.length > 0) {
      lines.push(BARE_WORDS[state]({ connections: listed(connections) }));
    }
  }
  const others = wirings
    .filter((wiring) => !known(wiring))
    .map((wiring) => wiring.connection);
  if (others.length > 0) {
    lines.push(m.came_wiring_other({ connections: listed(others) }));
  }
  return lines;
}
