/**
 * Every credential the stack holds, as a suite stands it in for a running
 * lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { Granted, Held, Inventory } from "../lib/credentials";
import type { Revoked, Rotation } from "../lib/revoked";

/** A password the operator supplied, in use by two consumers. */
export const webPassword: Held = {
  name: "qBittorrent web UI password",
  setting: "qbittorrent.password",
  location: "/srv/lemonfiber/secrets/qbittorrent",
  state: "active",
  origin: "operator",
  from: { origin: "bundled" },
  consumers: ["sonarr", "radarr"],
  fingerprint: "3f9a",
};

/** A key a plugin's service made, not proved lately, with an advisory. */
export const staleKey: Held = {
  name: "Komga API key",
  setting: "komga.api_key",
  location: "/srv/lemonfiber/secrets/komga",
  state: "stale",
  origin: "service",
  from: { origin: "plugin", named: "plugin-komga" },
  consumers: [],
  advisory: "It has not been proved in thirty days.",
};

/** The Komga key, granted to a third-party plugin that fills reading for it. */
export const komgaGrant: Granted = {
  plugin: "comic-shelf",
  credential: staleKey.setting,
  of: "komga",
  for: "library.read",
  at: 1_790_000_000,
};

/** Every credential, and what keeping them in files protects against. */
export const inventory: Inventory = {
  rehearsed: false,
  held: [webPassword, staleKey],
  grants: [komgaGrant],
  protection: {
    summary: "Each value is kept in a file only you can read.",
    against: ["Other accounts on this machine reading them."],
    not_against: ["Anyone who can act as you, or as root."],
  },
};

/** The name the reading of ending the Komga grant goes by. */
export const revokeOffer = "credentials-revoke:4b7e";

/** What ending the Komga grant would come to, as its reading names it. */
export const endingKomga: Revoked = {
  agreement: revokeOffer,
  ended: false,
  grant: komgaGrant,
  restarts: ["comic-shelf"],
};

/** What ending the Komga grant would come to, with nothing ended. */
export const wouldRevoke: Inventory = {
  ...inventory,
  rehearsed: true,
  revoked: endingKomga,
};

/** Ending the Komga grant under that reading, with its service restarted. */
export const revokedGrant: Inventory = {
  ...inventory,
  grants: [],
  revoked: { ...endingKomga, ended: true },
};

/** The certificate the media server presents inside the stack, made by lemonfiber. */
export const internalCertificate: Held = {
  name: "Media server internal certificate",
  setting: "internal-certificate",
  location: "/srv/lemonfiber/config/jellyfin/internal.pem",
  state: "active",
  origin: "lemonfiber",
  from: { origin: "bundled" },
  consumers: ["jellyfin-guard"],
  fingerprint: "9c41",
};

/** Every credential, the internal certificate among them. */
export const certified: Inventory = {
  ...inventory,
  held: [...inventory.held, internalCertificate],
};

/** The name the reading of replacing the internal certificate goes by. */
export const replaceOffer = "internal-certificate-replace:7d2a";

/** What replacing the internal certificate would come to, as its reading names it. */
export const replacingCertificate: Rotation = {
  credential: internalCertificate.name,
  consumers: [],
  offer: replaceOffer,
  settled: {
    settled: "rehearsed",
    detail:
      "Writes a new certificate and key for jellyfin, restarts it, and hands the new certificate to jellyfin-guard.",
    location: internalCertificate.location,
    afterwards: [],
  },
};

/** What replacing the internal certificate would come to, with nothing replaced. */
export const wouldReplace: Inventory = {
  ...certified,
  rotated: replacingCertificate,
};

/** The internal certificate replaced under that reading, and handed on. */
export const replacedCertificate: Inventory = {
  ...certified,
  rotated: {
    credential: internalCertificate.name,
    consumers: [{ consumer: "jellyfin-guard", reach: { reach: "updated" } }],
    settled: {
      settled: "replaced",
      observed: "jellyfin presented the new certificate at its internal port.",
    },
  },
};
