/**
 * Integration keys, as a suite stands them in for a running lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import { base64url, type ByKind } from "@lemonfiber/sdk-ts";
import type { Claimed, Listed, Listing, Minted } from "../lib/keys";
import type { Phone, Phones } from "../lib/phones";
import type { Wakeable, Woken } from "../lib/woken";

/** A read key Home Assistant has used. */
export const home: Listed = {
  name: "home",
  scope: "read",
  purpose: "home-assistant",
  state: "active",
  minted: 1_790_000_000,
  used: 1_790_003_600,
  member_minted: false,
};

/** A key a household member minted for themselves, never used. */
export const kits: Listed = {
  name: "kit-phone",
  scope: "member:kit",
  purpose: "other",
  state: "active",
  minted: 1_790_000_100,
  member_minted: true,
};

/** A key revoked. */
export const old: Listed = {
  name: "old-mcp",
  scope: "act",
  purpose: "mcp",
  state: "revoked",
  minted: 1_780_000_000,
  used: null,
  revoked: 1_789_000_000,
  member_minted: false,
};

/** Three keys, and what lemonfiber says of their purposes. */
export const listing: Listing = {
  keys: [home, kits, old],
  purposes: "What each key is for is its minter's word, and nothing checks it.",
  rehearsed: false,
};

/** The read key just minted, with the pin and address a program needs. */
export const made: Minted = {
  name: "home",
  scope: "read",
  purpose: "home-assistant",
  secret: `lfk_${crypto.randomUUID()}`,
  pin: "sha256:ab12",
  address: "192.0.2.10:7777",
};

/** A key minted where the stack is not yet served encrypted on the network. */
export const madeLocal: Minted = {
  name: "local",
  scope: "act",
  purpose: "mcp",
  secret: `lfk_${crypto.randomUUID()}`,
  caution:
    "The stack is not served on the network yet, so this key only works on this machine.",
};

/** A read key minted as a claim, its link carrying a claim made afresh for each run. */
export const claimed: Claimed = {
  name: "home",
  scope: "read",
  purpose: "home-assistant",
  link: `lemonfiber://key?claim=${crypto.randomUUID()}`,
  lapses: 1_790_000_600,
};

/** An Android phone's key, kept in its own chip and used once. */
export const pixel: Phone = {
  name: "pixel",
  app: "app.lemonfiber.companion",
  fingerprint: "ab".repeat(32),
  backing: "strongbox",
  registered: 1_790_000_000,
  used: 1_790_007_200,
};

/** An iPhone's key, never used. */
export const iphone: Phone = {
  name: "iphone",
  app: "app.lemonfiber.companion",
  fingerprint: "cd".repeat(32),
  backing: "enclave",
  registered: 1_790_000_300,
};

/** A phone's key revoked. */
export const tablet: Phone = {
  name: "tablet",
  app: "app.lemonfiber.companion",
  fingerprint: "ef".repeat(32),
  backing: "tee",
  registered: 1_780_000_000,
  used: null,
  revoked: 1_789_000_000,
};

/** Three phones' keys, as read. */
export const phones: Phones = {
  keys: [pixel, iphone, tablet],
  rehearsed: false,
};

/** The phones' keys once the iPhone's is revoked, naming it. */
export const unpaired: Phones = {
  keys: [pixel, { ...iphone, revoked: 1_790_010_000 }, tablet],
  rehearsed: false,
  revoked: "iphone",
};

/** A phone woken through its distributor, named by the host and the fingerprint of its address. */
export const pixelWoken: Wakeable = {
  name: "pixel",
  host: "push.example.test",
  fingerprint: "f7a263f8786e9f95",
  registered: 1_790_000_000,
};

/** Another phone woken through the same distributor, told apart by its fingerprint. */
export const tabletWoken: Wakeable = {
  name: "tablet",
  host: "push.example.test",
  fingerprint: "0c41d9e2b8a3576f",
  registered: 1_790_000_120,
};

/** A phone woken through another distributor. */
export const iphoneWoken: Wakeable = {
  name: "iphone",
  host: "wake.example.test",
  fingerprint: "9b3e5a0d17c2f468",
  registered: 1_790_000_300,
};

/** Three phones that can be woken, two of them through one distributor, as read. */
export const woken: Woken = {
  endpoints: [pixelWoken, tabletWoken, iphoneWoken],
  rehearsed: false,
};

/** The phones that can be woken once the iPhone is removed, naming it. */
export const unwoken: Woken = {
  endpoints: [pixelWoken, tabletWoken],
  rehearsed: false,
  removed: "iphone",
};

/** A security key this browser registered, never used. */
export const yubikey: Phone = {
  name: "yubikey",
  app: "lemonfiber.home.arpa",
  fingerprint: "ef".repeat(32),
  backing: "security-key",
  credential: base64url(new TextEncoder().encode("credential")),
  registered: 1_790_000_300,
};

/** The phones' keys beside this browser's, with authenticator metadata kept. */
export const browsing: Phones = {
  keys: [pixel, yubikey, { ...yubikey, name: "old", revoked: 1_790_000_600 }],
  metadata: { imported: 1_790_000_000, next_update: 1_792_000_000, serial: 71 },
  rehearsed: false,
};

/** The key this browser just registered, as the registration answers it. */
export const registered: ByKind["device-key"]["data"] = {
  name: "yubikey",
  app: "lemonfiber.home.arpa",
  fingerprint: "ef".repeat(32),
  backing: "security-key",
  registered: 1_790_000_300,
};

/** Authenticator metadata imported, revoking nothing. */
export const imported: ByKind["device-key-metadata"]["data"] = {
  imported: 1_790_000_000,
  next_update: 1_792_000_000,
  serial: 72,
  rehearsed: false,
  revoked: [],
};

/** A challenge the core issued, for a registration or a mint. */
export const challenged: ByKind["device-challenge"]["data"] = {
  challenge: "Y2hhbGxlbmdl",
  expires: 1_790_000_060,
};

/** The note lemonfiber gives with every browser it is let wake. */
export const vendorNote =
  "A wake sent to a browser goes through its vendor's push service.";

/** This browser just registered to be woken, with the note a browser's endpoint carries. */
export const browserWoken: ByKind["push-endpoint"]["data"] = {
  name: "laptop",
  host: "push.example.test",
  fingerprint: "5b1e0f7a9c3d2864",
  registered: 1_790_000_400,
  note: vendorNote,
  rehearsed: false,
};

/** The stack's public key, as a browser subscribes with it. */
export const pushKey: ByKind["push-key"]["data"] = {
  public_key: base64url(new Uint8Array(65).fill(4)),
};
