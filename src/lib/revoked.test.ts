import { describe, expect, it } from "vitest";
import {
  giveLines,
  replaceLines,
  revokedLines,
  revokeLines,
  type Rotation,
} from "./revoked";
import {
  endingKomga,
  giveOffer,
  givenGrant,
  givingPassword,
  internalCertificate,
  inventory,
  replacedCertificate,
  replaceOffer,
  replacingCertificate,
  revokedGrant,
  revokeOffer,
  wouldGive,
  wouldReplace,
  wouldRevoke,
  endingYours,
  givingYours,
  wouldGiveYours,
  wouldRevokeYours,
} from "../api/credentials";
import * as m from "../paraglide/messages.js";
import { NONE_CALLED } from "./whose";

const reading = endingKomga;

/** What stays once the Komga grant is ended, whichever way it went. */
const after = [
  m.credential_revoke_stays({
    plugin: "comic-shelf",
    capability: "library.read",
  }),
  m.grant_held({
    plugin: "comic-shelf",
    rotate: "lemonfiber credentials --rotate komga.api_key",
  }),
];

describe("what ending a grant would do", () => {
  it("names the grant, what restarts and what stays", () => {
    expect(revokeLines(reading, NONE_CALLED)).toStrictEqual([
      m.credential_revoke_ends({
        plugin: "comic-shelf",
        carried: m.grant_carries({ credential: "komga.api_key", of: "komga" }),
        capability: "library.read",
      }),
      m.credential_revoke_restarts({ services: "comic-shelf" }),
      ...after,
    ]);
  });

  it("says nothing restarts where nothing reads the credential", () => {
    expect(revokeLines({ ...reading, restarts: [] }, NONE_CALLED)[1]).toBe(
      m.credential_revoke_restarts_none(),
    );
  });
});

describe("what ending a grant never handed over says", () => {
  it("says nothing of a copy the plugin may hold", () => {
    expect(revokeLines({ ...reading, held: false }, NONE_CALLED)).not.toContain(
      after[1],
    );
  });
});

describe("what giving a grant that waits would do", () => {
  it("names the grant, what restarts and that the next seed hands it on", () => {
    expect(giveLines(givingPassword, NONE_CALLED)).toStrictEqual([
      m.credential_grant_gives({
        plugin: "comic-shelf",
        carried: m.grant_carries({
          credential: "qbittorrent.password",
          of: "qbittorrent",
        }),
        capability: "download.torrent",
      }),
      m.credential_grant_restarts({ services: "comic-shelf" }),
      m.credential_grant_seed(),
    ]);
  });

  it("says nothing restarts where nothing reads the credential", () => {
    expect(giveLines({ ...givingPassword, restarts: [] }, NONE_CALLED)[1]).toBe(
      m.credential_grant_restarts_none(),
    );
  });
});

describe("what a grant given came to", () => {
  it("says a reading gave nothing, and names it", () => {
    expect(revokedLines(wouldGive)).toStrictEqual([
      m.came_rehearsed(),
      m.reading_named({ offer: giveOffer }),
    ]);
  });

  it("says the grant was given and what restarted", () => {
    expect(revokedLines(givenGrant)).toStrictEqual([
      m.came_grant_given({
        plugin: "comic-shelf",
        carried: m.grant_carries({
          credential: "qbittorrent.password",
          of: "qbittorrent",
        }),
      }),
      m.came_grant_restarted({ services: "comic-shelf" }),
    ]);
  });

  it("says one not given, and why nothing restarted", () => {
    const why = "Docker is not answering.";
    const report = {
      ...givenGrant,
      granted: { ...givingPassword, restarts: [], unrestarted: why },
    };
    expect(revokedLines(report)).toStrictEqual([
      m.came_grant_not_given({
        plugin: "comic-shelf",
        carried: m.grant_carries({
          credential: "qbittorrent.password",
          of: "qbittorrent",
        }),
      }),
      m.came_grant_unrestarted({ why }),
    ]);
  });
});

describe("what a revoke came to", () => {
  it("says a reading changed nothing, and names it", () => {
    expect(revokedLines(wouldRevoke)).toStrictEqual([
      m.came_rehearsed(),
      m.reading_named({ offer: revokeOffer }),
    ]);
  });

  it("says the grant ended, what restarted, and what stays", () => {
    expect(revokedLines(revokedGrant)).toStrictEqual([
      m.came_grant_ended({
        plugin: "comic-shelf",
        carried: m.grant_carries({ credential: "komga.api_key", of: "komga" }),
      }),
      m.came_grant_restarted({ services: "comic-shelf" }),
      ...after,
    ]);
  });

  it("says the grant still stands, and why nothing restarted, in lemonfiber's words", () => {
    const why = "Docker is not answering.";
    const report = {
      ...revokedGrant,
      revoked: { ...reading, restarts: [], unrestarted: why },
    };
    expect(revokedLines(report)).toStrictEqual([
      m.came_grant_not_ended({
        plugin: "comic-shelf",
        carried: m.grant_carries({ credential: "komga.api_key", of: "komga" }),
      }),
      m.came_grant_unrestarted({ why }),
      ...after,
    ]);
  });

  it("counts the credentials where nothing was revoked", () => {
    expect(revokedLines(inventory)).toStrictEqual([
      m.came_credentials_read({ count: 2 }),
    ]);
  });
});

/** What the reading of replacing the internal certificate says a real run does. */
const readDetail =
  "Writes a new certificate and key for jellyfin, restarts it, and hands the new certificate to jellyfin-guard.";

/** A replacement that ran, settled as told, reaching nothing. */
const settledAs = (settled: Rotation["settled"]): Rotation => ({
  credential: internalCertificate.name,
  consumers: [],
  settled,
});

describe("what replacing the internal certificate would do", () => {
  it("says what a real run does and where the certificate written over is kept", () => {
    expect(replaceLines(replacingCertificate)).toStrictEqual([
      readDetail,
      m.credential_replace_location({ location: internalCertificate.location }),
    ]);
  });

  it("says what is owed afterwards and how far each reader would be reached", () => {
    const owed = "Restart jellyfin-guard once jellyfin answers.";
    const reading: Rotation = {
      ...replacingCertificate,
      consumers: [
        {
          consumer: "jellyfin-guard",
          reach: { reach: "pending", detail: owed },
        },
      ],
      settled: {
        settled: "rehearsed",
        detail: readDetail,
        location: internalCertificate.location,
        afterwards: [owed],
      },
    };
    expect(replaceLines(reading)).toStrictEqual([
      readDetail,
      m.credential_replace_location({ location: internalCertificate.location }),
      owed,
      m.came_consumer_pending({ consumer: "jellyfin-guard", detail: owed }),
    ]);
  });

  it("holds nothing to draw where the replacement already ran", () => {
    expect(
      replaceLines(
        settledAs({ settled: "replaced", observed: "It answered." }),
      ),
    ).toStrictEqual([]);
  });
});

describe("what replacing the internal certificate came to", () => {
  it("says a reading changed nothing, and names it", () => {
    expect(revokedLines(wouldReplace)).toStrictEqual([
      m.came_rehearsed(),
      m.reading_named({ offer: replaceOffer }),
    ]);
  });

  it("says a reading that named nothing changed nothing", () => {
    const unnamed = {
      ...wouldReplace,
      rotated: { ...replacingCertificate, offer: null },
    };
    expect(revokedLines(unnamed)).toStrictEqual([m.came_rehearsed()]);
  });

  it("says it is in force, what lemonfiber saw, and that each reader holds it", () => {
    expect(revokedLines(replacedCertificate)).toStrictEqual([
      m.came_certificate_replaced(),
      "jellyfin presented the new certificate at its internal port.",
      m.came_consumer_updated({ consumer: "jellyfin-guard" }),
    ]);
  });

  it("says it is in force and what it did not reach, in lemonfiber's words", () => {
    const detail = "jellyfin-guard did not answer; run the hand-out again.";
    const rotated: Rotation = {
      ...settledAs({ settled: "replaced-unproven", detail }),
      consumers: [
        { consumer: "jellyfin-guard", reach: { reach: "failed", detail } },
      ],
    };
    expect(revokedLines({ ...inventory, rotated })).toStrictEqual([
      m.came_certificate_replaced_unproven(),
      detail,
      m.came_consumer_failed({ consumer: "jellyfin-guard", detail }),
    ]);
  });

  it.each(["unproven", "refused"] as const)(
    "says a replacement %s left the certificate in force unchanged, and why",
    (settled) => {
      const detail = "jellyfin did not answer.";
      expect(
        revokedLines({ ...inventory, rotated: settledAs({ settled, detail }) }),
      ).toStrictEqual([m.came_certificate_kept(), detail]);
    },
  );

  it("says where a replacement comes from where lemonfiber does not make one", () => {
    const detail = "Your provider issues it.";
    expect(
      revokedLines({
        ...inventory,
        rotated: settledAs({ settled: "elsewhere", detail }),
      }),
    ).toStrictEqual([m.came_certificate_elsewhere(), detail]);
  });

  it("says a replacement settled in a word this page has no word for as such, and how far each reader was reached", () => {
    const rotated = {
      ...settledAs({ settled: "unknown", known: [] }),
      settled: { settled: "postponed" },
      consumers: [
        { consumer: "jellyfin-guard", reach: { reach: "queued" } },
        { consumer: "plex-guard", reach: { reach: "updated" } },
      ],
    } as unknown as Rotation;
    expect(revokedLines({ ...inventory, rotated })).toStrictEqual([
      m.said_unrecognised(),
      m.named_unrecognised({ name: "jellyfin-guard" }),
      m.came_consumer_updated({ consumer: "plex-guard" }),
    ]);
  });

  it("says the stack holds no internal certificate", () => {
    expect(
      revokedLines({
        ...inventory,
        rotated: settledAs({ settled: "unknown", known: [] }),
      }),
    ).toStrictEqual([m.came_certificate_unknown()]);
  });
});

describe("a grant of the operator's own credential, given or ended", () => {
  const indexer = m.grant_carries_yours({ credential: "INDEXER_APIKEY" });
  const usenet = m.grant_carries_yours({
    credential: "Usenet provider password",
  });

  it("is read as theirs, with its service going without it until they grant it again", () => {
    expect(revokeLines(endingYours, NONE_CALLED)).toStrictEqual([
      m.credential_revoke_ends({
        plugin: "nzb-fetch",
        carried: indexer,
        capability: "indexer.search",
      }),
      m.credential_revoke_restarts_none(),
      m.credential_revoke_stays_yours({
        plugin: "nzb-fetch",
        carried: indexer,
        capability: "indexer.search",
      }),
      m.grant_held({
        plugin: "nzb-fetch",
        rotate: "lemonfiber credentials --rotate INDEXER_APIKEY",
      }),
    ]);
  });

  it("says what came of it as theirs, by the name the credentials read gives it", () => {
    expect(
      revokedLines({
        ...wouldRevokeYours,
        rehearsed: false,
        revoked: { ...endingYours, ended: true },
      })[0],
    ).toBe(m.came_grant_ended({ plugin: "nzb-fetch", carried: indexer }));
    expect(
      revokedLines({
        ...wouldGiveYours,
        rehearsed: false,
        granted: { ...givingYours, given: true },
      })[0],
    ).toBe(m.came_grant_given({ plugin: "nzb-fetch", carried: usenet }));
  });
});
