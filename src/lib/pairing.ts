/**
 * Pairing a phone with this stack, replacing the certificate paired phones pin,
 * and how each asking reads.
 *
 * Two requests, each named as the endpoint names it. Pairing material is made
 * rather than read: the first one mints the stack's own identifier, and the
 * material expires, so each asking makes fresh material. It carries no
 * credential and admits nobody, so it is not asked about before it is sent.
 *
 * Replacing the certificate is asked for twice. Asked bare it replaces nothing
 * and answers with its reading, and the name that reading goes by. There is no
 * bare yes. The yes is the same request carrying that name and the operator
 * password, so what is replaced is what was read, or lemonfiber refuses and
 * says what moved. A replacement answers with the new material.
 */
import type { Arguments } from "../api/acting";
import { sameDoing, type Asker, type Family } from "./asker";
import type { Paired, Repinned } from "./paired";
import type { Pairing, Requested, Work } from "./work";

/** Every request the pairing panel makes. */
export const everyPairing: readonly Pairing[] = [
  "companion-pair",
  "companion-certificate",
];

/** Whether a record is of something the pairing panel asked for. */
export function isPairing(doing: Requested): doing is Pairing {
  const pairing: readonly Requested[] = everyPairing;
  return pairing.includes(doing);
}

/** One asking. */
export type Pair =
  /** Fresh pairing material. */
  | { readonly doing: "companion-pair" }
  /** What replacing the certificate would come to, with nothing replaced. */
  | { readonly doing: "companion-certificate" }
  /**
   * The certificate replaced, agreed to under the reading that named itself,
   * with the operator password.
   */
  | {
      readonly doing: "companion-certificate";
      readonly offer: string;
      readonly password: string;
    };

/** What to send for an asking: the stack names everything but a yes. */
export function givenForPair(pair: Pair): Arguments {
  if (!("offer" in pair)) return {};
  return { offer: pair.offer, password: pair.password };
}

/** How the pairing panel's requests are asked for. */
export const pairing: Family<Pair> = {
  owns: isPairing,
  question: () => undefined,
  given: givenForPair,
  same: sameDoing,
};

/** What one record says of the material standing: some, none, or nothing either way. */
function materialOf(one: Work): Paired | null | undefined {
  if (one.doing === "companion-pair") {
    return one.at === "done" && one.came.kind === "pairing"
      ? one.came.report
      : null;
  }
  if (one.given.offer === undefined || one.at === "declined") return undefined;
  if (one.at !== "done" || one.came.kind !== "certificate") return null;
  return one.came.report.replaced ? (one.came.report.pairing ?? null) : null;
}

/**
 * The material standing on the screen, where there is some: the newest the
 * panel asked for, once it came back, or the material a replacement answered
 * with. A replacement that may have run, and answered none, leaves none, since
 * older material pins the certificate it replaced.
 */
export function standingMaterial(work: readonly Work[]): Paired | undefined {
  for (const one of work) {
    const said = materialOf(one);
    if (said !== undefined) return said ?? undefined;
  }
  return undefined;
}

/** A reading of replacing the certificate standing for a yes, and its record. */
export interface Offered {
  /** The record, which is what putting the reading away puts away. */
  readonly id: string;
  /** The name the reading gave itself, which the yes carries. */
  readonly offer: string;
  /** What replacing it would come to. */
  readonly report: Repinned;
}

/**
 * The reading standing on the screen, where one is: the newest request this
 * panel asked for, answered with its reading and nothing replaced.
 */
export function standingReading(work: readonly Work[]): Offered | undefined {
  const newest = work.find((one) => isPairing(one.doing));
  if (newest?.at !== "done" || newest.came.kind !== "certificate") {
    return undefined;
  }
  const { report } = newest.came;
  const { offer } = report;
  if (report.replaced || offer === undefined || offer === null) {
    return undefined;
  }
  return { id: newest.id, offer, report };
}

/**
 * Everything the pairing panel is given to act with, and what pressing its
 * controls asks for.
 */
export type Pairer = Asker<Pair>;
