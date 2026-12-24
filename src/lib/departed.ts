/**
 * What taking somebody out of the household would cost, or cost, in lines a
 * record can carry.
 *
 * A reading names itself, the accounts that would go, how many of their
 * requests would be destroyed with them, and what happens to their watch
 * history in the stack's own words. A removal that ran says how far it got
 * across the media server and the request service, and the same of what
 * went.
 *
 * What lemonfiber writes into a report, such as the watch history statement
 * or what could not be done, is its own and is passed through unchanged. The
 * words around it live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import * as m from "../paraglide/messages.js";

/** What taking somebody out would cost, or cost. */
export type Departure = ByKind["removal"]["data"];

/** Which accounts would go, in one line. */
function accountsWould(report: Departure): string {
  const { name } = report;
  return report["asks-through-the-request-service"]
    ? m.came_remove_both_would({ name })
    : m.came_remove_media_would({ name });
}

/**
 * How far a removal got across the two services, in one line. Where no
 * request service account of theirs is named, lemonfiber found none or could
 * not read the service, and its findings say which.
 */
function accountsWent(report: Departure): string {
  const { name } = report;
  const asked = report["asks-through-the-request-service"];
  switch (report.revoked) {
    case "everywhere":
      return asked
        ? m.came_remove_both({ name })
        : m.came_remove_media({ name });
    case "media-server-only":
      return asked
        ? m.came_remove_media_only({ name })
        : m.came_remove_media_unread({ name });
    case "nothing":
      return m.came_remove_nothing({ name });
    default:
      return m.named_unrecognised({ name });
  }
}

/** How many of their requests would be destroyed, in one line. */
function requestsWould(count: number): string {
  if (count === 0) return m.came_remove_requests_none_would();
  if (count === 1) return m.came_remove_request_would();
  return m.came_remove_requests_would({ count });
}

/** How many of their requests were destroyed, in one line. */
function requestsWent(count: number): string {
  if (count === 0) return m.came_remove_requests_none();
  if (count === 1) return m.came_remove_request();
  return m.came_remove_requests({ count });
}

/** What taking somebody out would cost, or cost, line by line. */
export function departureLines(report: Departure): readonly string[] {
  const lines: string[] = [];
  if (report.confirmed) {
    lines.push(accountsWent(report), requestsWent(report.requests));
  } else {
    lines.push(
      m.came_rehearsed(),
      m.reading_named({ offer: report.offer }),
      accountsWould(report),
      requestsWould(report.requests),
    );
  }
  lines.push(report["watch-history"], ...report.findings);
  return lines;
}
