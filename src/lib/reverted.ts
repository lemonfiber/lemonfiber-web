/**
 * What a full reset to lemonfiber's own state would revert, or reverted, in
 * lines a reader can carry.
 *
 * A reading names itself and every edit of the operator's it would revert,
 * each with the lines that go against the lines lemonfiber puts back, every
 * connection whose drifted value goes back to lemonfiber's, and each of
 * lemonfiber's own guards it moves onto its plugin. A reset that ran says the
 * same of what it did.
 *
 * What lemonfiber writes into a report, such as a path, a diff or a reason, is
 * its own and is passed through unchanged. The words around it live in
 * `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { listed } from "./listed";
import { wiringLines } from "./wired";
import { unstoppedLines } from "./claimed";
import * as m from "../paraglide/messages.js";

/** What a full reset would revert, or reverted. */
export type Reset = ByKind["reset"]["data"];

/** One of lemonfiber's own guards a reset moves onto its plugin. */
type Guard = NonNullable<Reset["guards"]>[number];

/** One edit of the operator's a reset reverts, line by line. */
function editLines(
  { path, diff }: Reset["reverted"][number],
  done: boolean,
): readonly string[] {
  if (diff === "") {
    return [
      done
        ? m.came_reset_file_unseen_done({ path })
        : m.came_reset_file_unseen({ path }),
    ];
  }
  return [
    done ? m.came_reset_file_done({ path }) : m.came_reset_file({ path }),
    diff,
  ];
}

/** One guard a reset moved onto its plugin, or why it stays, in a line. */
function guardMoved({ plugin, service, taken, why }: Guard): string {
  if (taken) return m.came_reset_guard_moved({ plugin, service });
  return why === undefined || why === null
    ? m.came_reset_guard_stays({ plugin, service })
    : m.came_reset_guard_stays_why({ plugin, service, why });
}

/** One guard a reset would move onto its plugin, or why it would stay. */
function guardWouldMove({ plugin, service, taken, why }: Guard): string {
  if (taken) return m.came_reset_guard_would_move({ plugin, service });
  return why === undefined || why === null
    ? m.came_reset_guard_would_stay({ plugin, service })
    : m.came_reset_guard_would_stay_why({ plugin, service, why });
}

/** What a full reset would revert, or reverted, line by line. */
export function resetLines(report: Reset): readonly string[] {
  const done = report.confirmed;
  const lines: string[] = done
    ? [m.came_reset_done()]
    : [m.came_rehearsed(), m.reading_named({ offer: report.offer })];
  const connections = report.reverted_connections;
  if (report.reverted.length === 0 && connections.length === 0) {
    lines.push(m.came_reset_nothing());
  }
  lines.push(...report.reverted.flatMap((edit) => editLines(edit, done)));
  if (connections.length > 0) {
    const named = { connections: listed(connections) };
    lines.push(
      done
        ? m.came_reset_connections_done(named)
        : m.came_reset_connections(named),
    );
  }
  lines.push(...(report.guards ?? []).map(done ? guardMoved : guardWouldMove));
  const notPutBack = report.not_put_back ?? [];
  if (notPutBack.length > 0) {
    lines.push(m.came_reset_not_put_back(), ...wiringLines(notPutBack));
  }
  return [...lines, ...unstoppedLines(report.unstopped ?? [])];
}
