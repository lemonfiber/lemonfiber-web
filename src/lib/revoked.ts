/**
 * What ending a plugin's grant of a credential, or replacing the media
 * server's internal certificate, would come to, or came to, in lines a reader
 * can carry.
 *
 * A reading names the grant it would end, the plugin's services that would
 * restart once the credential is withdrawn, that the plugin stays installed
 * with what the credential was for left unfilled, and that a value already
 * handed is taken back only by rotating the credential. What a revoke that ran
 * came to says whether the grant ended, what restarted, and why nothing did
 * where lemonfiber says so.
 *
 * A reading of the replacement says what a real run would do, where the
 * certificate that would be written over is kept, what would still be owed
 * afterwards and how far the new one would reach each thing that reads it. What
 * a replacement that ran came to says whether it is in force and what each of
 * those holds now.
 *
 * What lemonfiber writes into a report is its own and is passed through
 * unchanged. The words around it live in `messages/`.
 */
import type { Inventory } from "./credentials";
import { listed } from "./listed";
import * as m from "../paraglide/messages.js";

/** What ending one grant would come to, or came to. */
export type Revoked = NonNullable<Inventory["revoked"]>;

/** What replacing a credential would come to, or came to. */
export type Rotation = NonNullable<Inventory["rotated"]>;

/** How far a replacement reached one thing that reads it. */
type Propagation = Rotation["consumers"][number];

/** What stays once a grant is ended, line by line. */
function afterLines(revoked: Revoked): readonly string[] {
  const { grant } = revoked;
  return [
    m.credential_revoke_stays({
      plugin: grant.plugin,
      capability: grant.for,
    }),
    m.credential_revoke_rotate({ credential: grant.credential }),
  ];
}

/**
 * What ending a grant would do, line by line: the grant it ends, what
 * restarts, and what stays.
 */
export function revokeLines(revoked: Revoked): readonly string[] {
  const { grant, restarts } = revoked;
  return [
    m.credential_revoke_ends({
      plugin: grant.plugin,
      credential: grant.credential,
      of: grant.of,
      capability: grant.for,
    }),
    restarts.length === 0
      ? m.credential_revoke_restarts_none()
      : m.credential_revoke_restarts({ services: listed(restarts) }),
    ...afterLines(revoked),
  ];
}

/** What a revoke that ran came to, line by line. */
function endedLines(revoked: Revoked): readonly string[] {
  const { grant, restarts, unrestarted } = revoked;
  const named = { plugin: grant.plugin, credential: grant.credential };
  const lines = [
    revoked.ended ? m.came_grant_ended(named) : m.came_grant_not_ended(named),
  ];
  if (restarts.length > 0) {
    lines.push(m.came_grant_restarted({ services: listed(restarts) }));
  }
  if (unrestarted !== undefined && unrestarted !== null) {
    lines.push(m.came_grant_unrestarted({ why: unrestarted }));
  }
  return [...lines, ...afterLines(revoked)];
}

/** How far a replacement reached one thing that reads it, in a line. */
function reachLine({ consumer, reach }: Propagation): string {
  switch (reach.reach) {
    case "updated":
      return m.came_consumer_updated({ consumer });
    case "pending":
      return m.came_consumer_pending({ consumer, detail: reach.detail });
    case "failed":
      return m.came_consumer_failed({ consumer, detail: reach.detail });
  }
}

/**
 * What replacing the certificate would do, line by line: what a real run
 * does, where the certificate written over is kept, what is owed afterwards and
 * whom the replacement reaches. Nothing but a reading holds these.
 */
export function replaceLines(rotation: Rotation): readonly string[] {
  const { settled } = rotation;
  if (settled.settled !== "rehearsed") return [];
  return [
    settled.detail,
    m.credential_replace_location({ location: settled.location }),
    ...settled.afterwards,
    ...rotation.consumers.map(reachLine),
  ];
}

/** What a replacement that ran came to, line by line. */
function replacedLines(rotation: Rotation): readonly string[] {
  const { settled } = rotation;
  switch (settled.settled) {
    case "replaced":
      return [
        m.came_certificate_replaced(),
        settled.observed,
        ...rotation.consumers.map(reachLine),
      ];
    case "replaced-unproven":
      return [
        m.came_certificate_replaced_unproven(),
        settled.detail,
        ...rotation.consumers.map(reachLine),
      ];
    case "rehearsed": {
      const { offer } = rotation;
      return offer === undefined || offer === null
        ? [m.came_rehearsed()]
        : [m.came_rehearsed(), m.credential_reading_named({ offer })];
    }
    case "elsewhere":
      return [m.came_certificate_elsewhere(), settled.detail];
    case "unknown":
      return [m.came_certificate_unknown()];
    case "refused":
    case "unproven":
      return [m.came_certificate_kept(), settled.detail];
  }
}

/**
 * What a record of the credentials panel's asking says it came to, line by
 * line. A reading says it changed nothing and names itself; the reading is
 * drawn whole beside its yes.
 */
export function revokedLines(report: Inventory): readonly string[] {
  const { revoked, rotated } = report;
  if (rotated !== undefined && rotated !== null) return replacedLines(rotated);
  if (revoked === undefined || revoked === null) {
    return [m.came_credentials_read({ count: report.held.length })];
  }
  if (report.rehearsed) {
    return [
      m.came_rehearsed(),
      m.credential_reading_named({ offer: revoked.agreement }),
    ];
  }
  return endedLines(revoked);
}
