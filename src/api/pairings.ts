/**
 * What making pairing material is answered with, as a suite stands it in for
 * a running lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { Paired, Repinned } from "../lib/paired";

/** The address a paired phone reaches, on the household network. */
export const reachAt = ["https:", "", "lemonfiber.local:8443"].join("/");

/** A certificate's fingerprint whose short form the spec states. */
const zeroes = "0".repeat(64);

/** The short form the spec states for that fingerprint. */
export const zeroesForm = "22VK-KPHH-NKH9-TUWA";

/** What would make every paired phone refuse this machine. */
export const replacing =
  "Replacing the certificate this address presents makes every paired phone refuse this machine until it is paired again.";

/** Fresh pairing material, as the one line a phone reads. */
export const material: Paired = {
  caution: null,
  compare: zeroesForm,
  material: {
    address: reachAt,
    expires: 1_790_000_000,
    fingerprint: zeroes,
    stack: "c1d2e3f4a5b6",
  },
  replacing,
  until: 1_790_629_200,
  written: "lemonfiber-pair:v1:c1d2e3f4a5b6",
};

/** A certificate's fingerprint whose short form the spec states. */
const effs = "f".repeat(64);

/** The short form the spec states for that fingerprint. */
export const effsForm = "Z9JL-Q3PK-BZ6M-HRQZ";

/** What replacing the certificate means for every paired phone. */
export const consequence =
  "Every phone paired with this machine refuses it from then on, as it should for a certificate it was never shown, until it is paired again with new material.";

/** What replacing the certificate means for a browser reaching this machine. */
export const browsers =
  "A browser reaching this machine's web interface over this certificate meets a new one, and asks whether to trust it.";

/** What replacing the certificate phones pin would do, read with nothing replaced. */
export const reading: Repinned = {
  browsers,
  compare: zeroesForm,
  consequence,
  device_keys: ["kitchen-phone"],
  fingerprint: zeroes,
  offer: "c2d3b1eb",
  pairing: null,
  push_endpoints: ["kitchen-phone"],
  rehearsed: false,
  replaced: false,
  unpaired: null,
};

/** The material a replacement answers with, for the new certificate. */
export const repaired: Paired = {
  ...material,
  compare: effsForm,
  material: { ...material.material, fingerprint: effs },
  written: "lemonfiber-pair:v1:c1d2e3f4a5b6:new",
};

/** What replacing the certificate came to: the new one, and the material for it. */
export const replaced: Repinned = {
  ...reading,
  compare: effsForm,
  fingerprint: effs,
  offer: null,
  pairing: repaired,
  replaced: true,
};
