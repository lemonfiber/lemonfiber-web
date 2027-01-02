/**
 * What installing, updating and removing a plugin is answered with, as a suite
 * stands them in for a running lemonfiber.
 *
 * Declared as the payload the kind it names carries, so the compiler asks
 * whether each field is one the contract has rather than whoever wrote the
 * reader and the body agreeing with each other.
 */
import type {
  PluginInstall,
  PluginPair,
  PluginRecipe,
  PluginRemoval,
  PluginTaking,
  PluginGranting,
  PluginUpdate,
  Plugs,
} from "../lib/plugged";
import type { Ended } from "../lib/ended";
import { plugins, subtitles } from "./installs";

/** The name the install's reading gives itself. */
export const installOffer = "plugin-install:9c41e2";

/** A value read from the stack and released to a host outside it. */
export const released: PluginPair = {
  value: "api_key",
  origin: "credential-store",
  to: "opensubtitles",
  approval: "api_key@opensubtitles",
  release: "The subtitle service needs the key to answer.",
  from: "sonarr",
};

/** A value carried to a service inside the stack, asking no approval. */
export const kept: PluginPair = {
  value: "language",
  origin: "",
  to: "subfetch",
};

/** A recipe that signs the fetcher in to an outside service. */
export const signIn: PluginRecipe = {
  id: "sign-in",
  title: "Sign in to the subtitle service",
  why: "Without an account the service answers ten times a day.",
  steps: [
    {
      id: "read-key",
      method: "GET",
      path: "/api/v3/config",
      to: "sonarr",
      native: "servarr",
    },
    {
      id: "login",
      method: "POST",
      path: "/login",
      to: "opensubtitles",
      native: null,
    },
  ],
  pairs: [released, kept],
};

/** What installing the fetcher would write, reach and prove, with nothing done. */
export const wouldInstall: PluginInstall = {
  asks: [],
  restarts: [],
  granting: [],
  sharing: [],
  waiting: [],
  changes: [
    {
      path: "/srv/lemonfiber/plugins/subfetch",
      puts: "directory",
      placeholders: [],
    },
    {
      path: "/srv/lemonfiber/compose/subfetch.yml",
      puts: "document",
      placeholders: [],
    },
    {
      path: "/srv/lemonfiber/proxy/routes.conf",
      puts: "upstream",
      placeholders: [],
    },
  ],
  overrides: [
    { setting: "bazarr.enabled", why: "It fetches subtitles itself." },
  ],
  contests: [
    {
      capability: "subtitles",
      by: "jellyfin",
      claimants: ["bazarr", "subfetch"],
      goes_on: false,
      now: { service: "bazarr", called: "Bazarr" },
      candidates: [
        { service: "bazarr", called: "Bazarr" },
        { service: "subfetch", called: "Subtitle Fetch" },
      ],
    },
  ],
  standing_by: [],
  proofs: [
    {
      proof: "answers",
      asks: "GET /health",
      establishes: "The fetcher answers.",
      why: "A fetcher that does not answer fetches nothing.",
      of: "subfetch",
    },
    {
      proof: "lists",
      asks: "GET /languages",
      establishes: "It lists the languages it fetches.",
      why: "The language setting is chosen from this list.",
      of: null,
    },
  ],
  recipes_ran: [],
  recorded: false,
  taking: [],
  would: {
    ...subtitles,
    recipes: [signIn],
    services: [
      {
        service: "subfetch",
        image: "ghcr.io/example/subfetch",
        tag: "1.4.0",
        digest: "sha256:3b1f",
        config_path: "plugins/subtitle-fetch/subfetch",
        takes_data: true,
        reached: { tier: "household", hostname: "subs.home", port: 8080 },
      },
      {
        service: "subfetch-worker",
        image: "ghcr.io/example/subfetch-worker",
        tag: "1.4.0",
        digest: "sha256:77aa",
        config_path: "plugins/subtitle-fetch/worker",
        takes_data: false,
        reached: { tier: "loopback", port: 9090 },
      },
      {
        service: "subfetch-cron",
        image: "ghcr.io/example/subfetch-cron",
        tag: "1.4.0",
        digest: "sha256:88bb",
        config_path: "plugins/subtitle-fetch/cron",
        takes_data: false,
      },
    ],
    declared: {
      reaches: ["opensubtitles"],
      secrets: [
        {
          id: "account",
          of: "opensubtitles",
          why: "To sign in for more answers.",
        },
      ],
      license: "MIT",
      upstream: "example.org/subtitle-fetch",
      reviewed: false,
      claims: ["subtitles"],
    },
  },
};

/** A service of a plugin taking the egress guard's privileged shape. */
export const guarding: PluginTaking = {
  service: "tunnel",
  shape: "egress-guard",
  grants: ["NET_ADMIN"],
  devices: ["/dev/net/tun"],
  grouped: false,
  approval: "egress-guard@tunnel",
};

/** The series manager's key, crossing to the fetcher to fill subtitles. */
export const crossing: PluginGranting = {
  credential: "sonarr.api_key",
  owner: "service",
  of: "sonarr",
  for: "subtitles",
  approval: "sonarr.api_key@subtitle-fetch",
};

/** The torrent client's password, which the fetcher's search would carry. */
export const carried: PluginGranting = {
  credential: "qbittorrent.password",
  owner: "service",
  of: "qbittorrent",
  for: "download.torrent",
  asks: "subfetch",
  approval: "qbittorrent.password@subtitle-fetch",
};

/**
 * The operator's own Usenet password, which the fetcher's downloader would be
 * handed to fill Usenet downloading.
 */
export const handedYours: PluginGranting = {
  credential: "USENET_PASS",
  owner: "operator",
  for: "download.usenet",
  asks: "subnzb",
  approval: "USENET_PASS@subtitle-fetch",
};

/** The operator's own indexer key, handed to the plugin for its own search. */
export const grantedYours: PluginGranting = {
  credential: "INDEXER_APIKEY",
  owner: "operator",
  for: "indexer.search",
  approval: "INDEXER_APIKEY@subtitle-fetch",
};

/** The grant of that password, which an act ends while the fetcher may still hold it. */
export const endedCarried: Ended = {
  grant: {
    plugin: "subtitle-fetch",
    credential: "qbittorrent.password",
    owner: "service",
    of: "qbittorrent",
    for: "download.torrent",
    asks: "subfetch",
    state: "granted",
    at: 1_790_000_000,
  },
  held: true,
  rotate: "lemonfiber credentials --rotate qbittorrent.password",
};

/** The grant of the operator's own Usenet password, which an act ends. */
export const endedYours: Ended = {
  grant: {
    plugin: "subtitle-fetch",
    credential: "USENET_PASS",
    owner: "operator",
    for: "download.usenet",
    asks: "subnzb",
    state: "granted",
    at: 1_790_000_000,
  },
  held: true,
  rotate: "lemonfiber credentials --rotate USENET_PASS",
};

/** What installing the fetcher would come to, were that key to cross to it. */
export const wouldInstallGranting: PluginInstall = {
  ...wouldInstall,
  granting: [crossing],
};

/**
 * What installing the fetcher would come to, were the operator's own Usenet
 * password and indexer key to cross to it beside the series manager's key, and
 * a grant of the password to end.
 */
export const wouldInstallYours: PluginInstall = {
  ...wouldInstall,
  granting: [crossing, handedYours, grantedYours],
  ended: [endedYours],
};

/** What installing the fetcher would come to, were one of its services to take that shape. */
export const wouldInstallGuarded: PluginInstall = {
  ...wouldInstall,
  taking: [guarding],
};

/**
 * What installing the fetcher would come to where it waits for an account
 * only the operator holds, and for its language among the ones it serves.
 */
export const wouldInstallWaiting: PluginInstall = {
  ...wouldInstall,
  waiting: [
    {
      service: "subtitle-fetch",
      wants: [
        {
          kind: "setting",
          setting: "subtitle-fetch:language",
          choices: ["en", "nl"],
        },
        { kind: "secret", secret: "subtitle-fetch:account-key" },
      ],
    },
  ],
};

/** What installing the fetcher would come to where another service goes on filling what it can. */
export const wouldInstallStandingBy: PluginInstall = {
  ...wouldInstall,
  contests: [],
  standing_by: [
    {
      capability: "transcripts",
      filler: { service: "whisper", called: "Whisper" },
      candidate: { service: "subfetch", called: "Subtitle Fetch" },
      running: false,
    },
  ],
};

/** The reading of an install, standing for a yes. */
export const readInstall: Plugs = {
  ...plugins,
  rehearsed: true,
  agreement: installOffer,
  install: wouldInstall,
};

/** The install made under that reading, every proof held and nothing broken. */
export const installed: PluginInstall = {
  ...wouldInstall,
  recorded: true,
  against: "service",
  proofs: wouldInstall.proofs.map((proof) => ({
    ...proof,
    came_to: { outcome: "passed" },
  })),
  recipes_ran: [{ recipe: "sign-in", held: true, steps: [] }],
  verified: { broke: [], unsettled: [] },
};

/** What the install made under that reading was answered with. */
export const madeInstall: Plugs = { ...plugins, install: installed };

/** What updating the fetcher would come to. */
export const wouldUpdate: PluginUpdate = {
  plugin: "subtitle-fetch",
  from: "1.4.0",
  to: "1.5.0",
  interrupts: ["subfetch"],
  install: wouldInstall,
  went_back: { rehearsed: true, reversed: [], left: [] },
  reshipped: [],
};

/** Updating the fetcher, with one service whose data goes back and one whose data does not. */
export const wouldUpdateData: PluginUpdate = {
  ...wouldUpdate,
  steps: [
    {
      service: "subfetch",
      current: "1.4.0",
      target: "1.5.0",
      jump: "minor",
      irreversible: false,
      refused: false,
      because:
        "1.5.0 may migrate its state on first start, so 1.4.0 is kept with its data for 30 days at most: undoing the update in that time puts both back as they were just before it, and sets aside what was stored since",
    },
    {
      service: "subfetch-index",
      current: "7.1",
      target: "8.0",
      jump: "major",
      irreversible: true,
      refused: false,
      because:
        "8.0 may migrate its state on first start, and no earlier version of a plugin is kept, as you set it: only restoring the backup made before anything opens it leads back to 7.1",
    },
  ],
};

/** What removing the fetcher would come to. */
export const wouldRemove: PluginRemoval = {
  plugin: "subtitle-fetch",
  interrupts: [],
  leaves: [{ capability: "subtitles", filled_by: "subtitle-fetch" }],
  removed: false,
  went_back: {
    rehearsed: true,
    reversed: [
      {
        target: "subfetch",
        action: { does: "delete", path: "/srv/lemonfiber/plugins/subfetch" },
      },
    ],
    left: [],
  },
};
