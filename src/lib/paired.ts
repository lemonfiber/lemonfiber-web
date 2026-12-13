/**
 * Pairing material for a phone, in lines a record can carry.
 *
 * Pairing material names the address the phone reaches, the certificate that
 * address presents, when the material stops being good and the stack's own
 * identifier. It carries no credential: the phone still signs in with the
 * operator's own. What would make every paired phone refuse this machine is
 * said beside it, now rather than when it happens. The short form of the
 * fingerprint a person compares with the phone comes with it, worked out by
 * lemonfiber rather than here.
 *
 * Replacing the certificate phones pin is read first. The reading says the
 * certificate presented now in the short form a phone compares, what replacing
 * it means for every paired phone and for a browser, and the device keys and
 * push endpoints each on a phone that is paired again. What a replacement came
 * to says the new certificate's short form, and carries the new material.
 *
 * What lemonfiber writes into the material and the report is its own and is
 * passed through unchanged. The words around them live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { whenOf } from "./instant";
import { listed } from "./listed";
import * as m from "../paraglide/messages.js";

/** Pairing material, and what the operator is told beside it. */
export type Paired = ByKind["pairing"]["data"];

/** What replacing the certificate phones pin would come to, or came to. */
export type Repinned = ByKind["certificate"]["data"];

/** What making pairing material came to, line by line. */
export function pairingLines(report: Paired): readonly string[] {
  const lines: string[] = [
    m.came_pairing_address({ address: report.material.address }),
    m.came_pairing_until({ until: whenOf(report.until) }),
  ];
  if (report.caution !== undefined && report.caution !== null) {
    lines.push(report.caution);
  }
  lines.push(report.replacing);
  return lines;
}

/** The certificate a phone compares, in its short form, line by line. */
function comparedLine(report: Repinned): string {
  const { compare } = report;
  if (compare === undefined || compare === null) {
    return m.came_certificate_unread();
  }
  return report.replaced
    ? m.came_certificate_new({ compare })
    : m.came_certificate_presented({ compare });
}

/** The phones' device keys a replacement pairs again, as one line. */
function keysLine(keys: Repinned["device_keys"]): string {
  if (keys === undefined || keys === null)
    return m.came_certificate_keys_unread();
  if (keys.length === 0) return m.came_certificate_keys_none();
  return m.came_certificate_keys({ names: listed(keys) });
}

/** The push endpoints a replacement pairs again, as one line. */
function endpointsLine(endpoints: Repinned["push_endpoints"]): string {
  if (endpoints === undefined || endpoints === null) {
    return m.came_certificate_endpoints_unread();
  }
  if (endpoints.length === 0) return m.came_certificate_endpoints_none();
  return m.came_certificate_endpoints({ names: listed(endpoints) });
}

/** What replacing the certificate phones pin would come to, or came to, line by line. */
export function certificateLines(report: Repinned): readonly string[] {
  const lines: string[] = [];
  if (report.replaced) lines.push(m.came_certificate_replaced());
  lines.push(
    comparedLine(report),
    report.consequence,
    keysLine(report.device_keys),
    endpointsLine(report.push_endpoints),
    report.browsers,
  );
  if (report.unpaired !== undefined && report.unpaired !== null) {
    lines.push(report.unpaired);
  }
  return lines;
}
