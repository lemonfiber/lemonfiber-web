/**
 * Every credential the stack holds, as a suite stands it in for a running
 * lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type { Granted, Held, Inventory } from "../lib/credentials";
import type { Given, Revoked, Rotation } from "../lib/revoked";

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
  owner: "service",
  of: "komga",
  for: "library.read",
  state: "granted",
  at: 1_790_000_000,
};

/**
 * The qBittorrent password, which the comic shelf's fetcher asks for to reach
 * the torrent client, and is not granted.
 */
export const waitingGrant: Granted = {
  plugin: "comic-shelf",
  credential: webPassword.setting,
  owner: "service",
  of: "qbittorrent",
  for: "download.torrent",
  asks: "fetcher",
  state: "waiting",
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
  held: true,
  rotate: "lemonfiber credentials --rotate komga.api_key",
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

/** Every credential, with the qBittorrent password waiting for a grant. */
export const waiting: Inventory = {
  ...inventory,
  grants: [komgaGrant, waitingGrant],
};

/** The name the reading of granting the qBittorrent password goes by. */
export const giveOffer = "credentials-grant:9d1c";

/** What granting the qBittorrent password would come to, as its reading names it. */
export const givingPassword: Given = {
  agreement: giveOffer,
  given: false,
  grant: waitingGrant,
  restarts: ["comic-shelf"],
};

/** What granting the qBittorrent password would come to, with nothing given. */
export const wouldGive: Inventory = {
  ...waiting,
  rehearsed: true,
  granted: givingPassword,
};

/** The qBittorrent password granted under that reading. */
export const givenGrant: Inventory = {
  ...inventory,
  grants: [
    komgaGrant,
    { ...waitingGrant, state: "granted", at: 1_790_000_600 },
  ],
  granted: { ...givingPassword, given: true },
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

/** The operator's own Usenet password, which lemonfiber hands the Usenet client. */
export const usenetPassword: Held = {
  name: "Usenet provider password",
  setting: "USENET_PASS",
  location: "/srv/lemonfiber/.env",
  state: "active",
  origin: "operator",
  from: { origin: "operator" },
  consumers: ["sabnzbd"],
};

/**
 * The operator's own Usenet password, which the downloader of a third-party
 * plugin that fills Usenet downloading waits to be handed.
 */
export const yoursWaiting: Granted = {
  plugin: "nzb-fetch",
  credential: usenetPassword.setting,
  owner: "operator",
  for: "download.usenet",
  asks: "nzbget",
  state: "waiting",
};

/** The operator's own indexer key, granted to that plugin for its own search. */
export const yoursGranted: Granted = {
  plugin: "nzb-fetch",
  credential: "INDEXER_APIKEY",
  owner: "operator",
  for: "indexer.search",
  state: "granted",
  at: 1_790_000_000,
};

/**
 * Every credential, with the operator's Usenet password waiting for a grant
 * and their indexer key, which this read does not list, granted.
 */
export const yoursInventory: Inventory = {
  ...inventory,
  held: [...inventory.held, usenetPassword],
  grants: [komgaGrant, yoursWaiting, yoursGranted],
};

/** The name the reading of granting the Usenet password goes by. */
export const giveYoursOffer = "credentials-grant:3a7f";

/** What granting the operator's Usenet password would come to. */
export const givingYours: Given = {
  agreement: giveYoursOffer,
  given: false,
  grant: yoursWaiting,
  restarts: ["nzbget"],
};

/** What granting the operator's Usenet password would come to, with nothing given. */
export const wouldGiveYours: Inventory = {
  ...yoursInventory,
  rehearsed: true,
  granted: givingYours,
};

/** The name the reading of ending the indexer key's grant goes by. */
export const revokeYoursOffer = "credentials-revoke:8e20";

/** What ending the grant of the operator's indexer key would come to. */
export const endingYours: Revoked = {
  agreement: revokeYoursOffer,
  ended: false,
  grant: yoursGranted,
  restarts: [],
  held: true,
  rotate: "lemonfiber credentials --rotate INDEXER_APIKEY",
};

/** What ending that grant would come to, with nothing ended. */
export const wouldRevokeYours: Inventory = {
  ...yoursInventory,
  rehearsed: true,
  revoked: endingYours,
};
