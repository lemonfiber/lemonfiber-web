/**
 * Ending a third-party plugin's grant of a credential, another service's or the
 * operator's own, giving one that waits for a grant, and replacing the certificate the media server
 * presents inside the stack, and how each asking reads.
 *
 * Three requests, each named as the endpoint names it, each asked for twice.
 * Asked bare it changes nothing and answers with its reading: the grant it
 * would end or give and what would restart, or what replacing the certificate
 * would do and who is handed the new one, and the name that reading goes by. There is no
 * bare yes. The yes is the same request carrying that name, so what changes is
 * what was read, or lemonfiber refuses and says what moved.
 */
import type { Arguments } from "../api/acting";
import { sameDoing, type Asker, type Family } from "./asker";
import type { Came } from "./came";
import { calledIn, type Inventory } from "./credentials";
import {
  giveLines,
  replaceLines,
  revokeLines,
  type Given,
  type Revoked,
  type Rotation,
} from "./revoked";
import type { Revoking } from "./requested";
import type { Requested, Work } from "./work";
import type { Called } from "./whose";
import * as m from "../paraglide/messages.js";

/** Every request the credentials panel makes. */
export const everyRevoking: readonly Revoking[] = [
  "credentials-revoke",
  "credentials-grant",
  "internal-certificate-replace",
];

/** Whether a record is of something the credentials panel asked for. */
export function isRevoking(doing: Requested): doing is Revoking {
  const revoking: readonly Requested[] = everyRevoking;
  return revoking.includes(doing);
}

/**
 * The grant asked about, to end or to give: the plugin that holds it or waits
 * for it, and the credential it is of.
 */
interface Grant {
  readonly doing: "credentials-revoke" | "credentials-grant";
  readonly plugin: string;
  readonly credential: string;
}

/** The certificate the media server presents inside the stack, asked about. */
interface Certificate {
  readonly doing: "internal-certificate-replace";
}

/** One asking. */
export type Revoke =
  /** What ending or giving the grant would come to, with nothing changed. */
  | Grant
  /** The grant ended or given, agreed to under the reading that named itself. */
  | (Grant & { readonly offer: string })
  /** What replacing the certificate would come to, with nothing replaced. */
  | Certificate
  /** The certificate replaced, agreed to under the reading that named itself. */
  | (Certificate & { readonly offer: string });

/** The setting the media server's internal certificate is listed under. */
export const INTERNAL_CERTIFICATE = "internal-certificate";

/** What to send for one asking. */
export function givenForRevoke(revoke: Revoke): Arguments {
  const agreed = "offer" in revoke ? { offer: revoke.offer } : {};
  if (revoke.doing === "internal-certificate-replace") return agreed;
  return { plugin: revoke.plugin, credential: revoke.credential, ...agreed };
}

/** How the credentials panel's requests are asked for. */
export const revoking: Family<Revoke> = {
  owns: isRevoking,
  question: () => undefined,
  given: givenForRevoke,
  same: sameDoing,
};

/** The replacement a report reads, where it holds one that has not been made. */
function readReplacement(report: Inventory): Rotation | undefined {
  const { rotated } = report;
  if (rotated === undefined || rotated === null) return undefined;
  return rotated.settled.settled === "rehearsed" ? rotated : undefined;
}

/**
 * Whether what a piece of work came to changed the grants or the certificate,
 * which changes what the settings screen reads. A reading changed nothing.
 */
export function changedByRevoking(came: Came): boolean {
  if (came.kind !== "credentials" || came.report.rehearsed) return false;
  return readReplacement(came.report) === undefined;
}

/** A reading of ending a grant standing for a yes, and the record it came on. */
export interface OfferedGrant {
  readonly doing: "credentials-revoke";
  /** The record, which is what putting the reading away puts away. */
  readonly id: string;
  /** The name the reading gave itself, which the yes carries. */
  readonly offer: string;
  /** The plugin that holds the grant. */
  readonly plugin: string;
  /** The credential the grant is of. */
  readonly credential: string;
  /** What ending it would come to. */
  readonly revoked: Revoked;
  /** What the reading calls each credential, for the operator's own to be named by. */
  readonly called: Called;
}

/** A reading of giving a grant that waits standing for a yes, and its record. */
export interface OfferedGiving {
  readonly doing: "credentials-grant";
  /** The record, which is what putting the reading away puts away. */
  readonly id: string;
  /** The name the reading gave itself, which the yes carries. */
  readonly offer: string;
  /** The plugin waiting for the grant. */
  readonly plugin: string;
  /** The credential the grant is of. */
  readonly credential: string;
  /** What giving it would come to. */
  readonly given: Given;
  /** What the reading calls each credential, for the operator's own to be named by. */
  readonly called: Called;
}

/** A reading of replacing the certificate standing for a yes, and its record. */
export interface OfferedReplacement {
  readonly doing: "internal-certificate-replace";
  /** The record, which is what putting the reading away puts away. */
  readonly id: string;
  /** The name the reading gave itself, which the yes carries. */
  readonly offer: string;
  /** What replacing it would come to. */
  readonly rotation: Rotation;
}

/** A reading standing for a yes. */
export type Offered = OfferedGrant | OfferedGiving | OfferedReplacement;

/** The reading a report holds for the grant asked about, where it holds one. */
function grantOffered(
  id: string,
  given: Work["given"],
  report: Inventory,
): OfferedGrant | undefined {
  const { revoked } = report;
  const { plugin, credential } = given;
  if (!report.rehearsed) return undefined;
  if (revoked === undefined || revoked === null) return undefined;
  if (plugin === undefined || credential === undefined) return undefined;
  const offer = revoked.agreement;
  return {
    doing: "credentials-revoke",
    id,
    offer,
    plugin,
    credential,
    revoked,
    called: calledIn(report),
  };
}

/** The reading a report holds for the grant asked to be given, where it holds one. */
function givingOffered(
  id: string,
  given: Work["given"],
  report: Inventory,
): OfferedGiving | undefined {
  const { granted } = report;
  const { plugin, credential } = given;
  if (!report.rehearsed) return undefined;
  if (granted === undefined || granted === null) return undefined;
  if (plugin === undefined || credential === undefined) return undefined;
  return {
    doing: "credentials-grant",
    id,
    offer: granted.agreement,
    plugin,
    credential,
    given: granted,
    called: calledIn(report),
  };
}

/** The reading a report holds for the certificate, where it holds one. */
function replacementOffered(
  id: string,
  report: Inventory,
): OfferedReplacement | undefined {
  const rotation = readReplacement(report);
  const offer = rotation?.offer;
  if (rotation === undefined || offer === undefined || offer === null) {
    return undefined;
  }
  return { doing: "internal-certificate-replace", id, offer, rotation };
}

/**
 * The reading standing on the screen, where one is: the newest request this
 * panel asked for, answered with its reading and nothing changed.
 */
export function standingRevoke(work: readonly Work[]): Offered | undefined {
  const newest = work.find((one) => isRevoking(one.doing));
  if (newest?.at !== "done" || newest.came.kind !== "credentials") {
    return undefined;
  }
  const { report } = newest.came;
  if (newest.doing === "internal-certificate-replace") {
    return replacementOffered(newest.id, report);
  }
  return newest.doing === "credentials-grant"
    ? givingOffered(newest.id, newest.given, report)
    : grantOffered(newest.id, newest.given, report);
}

/** A reading standing for a yes, as the screen draws it. */
export interface Drawn {
  /** What the reading is headed by. */
  readonly title: string;
  /** What the reading is, and what saying yes agrees to. */
  readonly prose: string;
  /** What the request would do, line by line. */
  readonly lines: readonly string[];
  /** What the yes says. */
  readonly yes: string;
  /** What the yes asks for. */
  readonly agreed: Revoke;
}

/** How a reading standing for a yes is drawn, and what its yes asks for. */
export function drawnOffer(offered: Offered): Drawn {
  const { offer } = offered;
  if (offered.doing === "internal-certificate-replace") {
    return {
      title: m.credential_replace_title(),
      prose: m.credential_replace_prose({ offer }),
      lines: replaceLines(offered.rotation),
      yes: m.action_certificate_replace_yes({ offer }),
      agreed: { doing: offered.doing, offer },
    };
  }
  const { plugin, credential } = offered;
  if (offered.doing === "credentials-grant") {
    return {
      title: m.credential_grant_title(),
      prose: m.credential_grant_prose({ offer }),
      lines: giveLines(offered.given, offered.called),
      yes: m.action_grant_give_yes({ offer }),
      agreed: { doing: offered.doing, plugin, credential, offer },
    };
  }
  return {
    title: m.credential_revoke_title(),
    prose: m.credential_revoke_prose({ offer }),
    lines: revokeLines(offered.revoked, offered.called),
    yes: m.action_grant_revoke_yes({ offer }),
    agreed: { doing: offered.doing, plugin, credential, offer },
  };
}

/**
 * Everything the credentials panel is given to act with, and what pressing
 * its controls asks for.
 */
export type Revoker = Asker<Revoke>;
