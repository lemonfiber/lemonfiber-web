import { unreachable } from "@lemonfiber/sdk-ts";
import { describe, expect, it } from "vitest";
import {
  calledBy,
  calledIn,
  grantLines,
  grantsOf,
  heldLines,
  strayGrantLines,
  strayGrants,
  waitingIn,
  waits,
  wordOfMaker,
  wordOfOwner,
  wordOfState,
  type Held,
} from "./credentials";
import { whenOf } from "./instant";
import {
  inventory,
  komgaGrant,
  staleKey,
  waiting,
  waitingGrant,
  webPassword,
  yoursGranted,
  yoursInventory,
  yoursWaiting,
} from "../api/credentials";
import { NONE_CALLED } from "./whose";
import * as m from "../paraglide/messages.js";

describe("one credential, without its value", () => {
  it("says where it stands, who made it, whose it is, where it lives and what signs in with it", () => {
    expect(heldLines(webPassword)).toStrictEqual([
      m.credential_active(),
      m.credential_by_operator(),
      m.credential_of_stack(),
      m.credential_location({ location: webPassword.location }),
      m.credential_setting({ setting: "qbittorrent.password" }),
      m.credential_consumers({ consumers: "sonarr, radarr" }),
      m.credential_fingerprint({ fingerprint: "3f9a" }),
    ]);
  });

  it("says nothing signs in with it, and passes lemonfiber's advisory on", () => {
    expect(heldLines(staleKey)).toStrictEqual([
      m.credential_stale(),
      m.credential_by_service(),
      m.credential_of_plugin({ named: "plugin-komga" }),
      m.credential_location({ location: staleKey.location }),
      m.credential_setting({ setting: "komga.api_key" }),
      m.credential_unused(),
      staleKey.advisory,
    ]);
  });

  it("has a word for every state, and says so of one it has none for", () => {
    const states: readonly [Held["state"], string][] = [
      ["absent", m.credential_absent()],
      ["active", m.credential_active()],
      ["stale", m.credential_stale()],
      ["invalid", m.credential_invalid()],
      ["rotating", m.credential_rotating()],
      ["superseded", m.credential_superseded()],
    ];
    for (const [state, word] of states) expect(wordOfState(state)).toBe(word);
    expect(wordOfState("lost" as unknown as Held["state"])).toBe(
      m.credential_state_other(),
    );
  });

  it("has a word for whoever made it", () => {
    expect(wordOfMaker("lemonfiber")).toBe(m.credential_by_lemonfiber());
    expect(wordOfMaker("someone" as unknown as Held["origin"])).toBe(
      m.credential_by_other(),
    );
  });

  it("has words for whose it is, however that was settled", () => {
    const cases: readonly [Held["from"], string][] = [
      [{ origin: "operator" }, m.credential_of_stack()],
      [
        { origin: "orphaned", named: "plugin-old" },
        m.credential_of_plugin({ named: "plugin-old" }),
      ],
      [
        {
          origin: "overridden",
          named: "plugin-new",
          replaced: { from: { origin: "bundled" }, withheld: false },
        },
        m.credential_of_plugin({ named: "plugin-new" }),
      ],
      [
        { origin: "unknown", why: "The record would not read." },
        m.credential_of_unknown({ why: "The record would not read." }),
      ],
    ];
    for (const [from, word] of cases) expect(wordOfOwner(from)).toBe(word);
    expect(
      wordOfOwner({ origin: "elsewhere" } as unknown as Held["from"]),
    ).toBe(m.credential_of_other());
  });
});

describe("each grant of a credential to a plugin", () => {
  const elsewhere = {
    ...komgaGrant,
    credential: "sonarr.api_key",
    of: "sonarr",
  };

  it("sits beside the credential it crosses, and nowhere else", () => {
    expect(grantsOf(staleKey, inventory.grants)).toStrictEqual([komgaGrant]);
    expect(grantsOf(webPassword, inventory.grants)).toStrictEqual([]);
  });

  it("names the plugin, what it was granted for and when", () => {
    expect(grantLines(komgaGrant, NONE_CALLED)).toStrictEqual([
      m.credential_granted({
        plugin: "comic-shelf",
        capability: "library.read",
        when: whenOf(1_790_000_000),
      }),
    ]);
  });

  it("is still drawn where its credential is listed nowhere, naming the credential and whose it is", () => {
    const strayed = { ...inventory, grants: [komgaGrant, elsewhere] };
    expect(strayGrants(strayed)).toStrictEqual([elsewhere]);
    expect(strayGrantLines(elsewhere, NONE_CALLED)).toStrictEqual([
      m.credential_granted_stray({
        carried: m.grant_carries({
          credential: "sonarr.api_key",
          of: "sonarr",
        }),
        plugin: "comic-shelf",
        capability: "library.read",
        when: whenOf(1_790_000_000),
      }),
    ]);
  });

  it("says the record does not say when a grant was approved, where it does not", () => {
    expect(grantLines({ ...komgaGrant, at: null }, NONE_CALLED)).toStrictEqual([
      m.credential_granted_undated({
        plugin: "comic-shelf",
        capability: "library.read",
      }),
    ]);
    expect(
      strayGrantLines({ ...elsewhere, at: null }, NONE_CALLED),
    ).toStrictEqual([
      m.credential_granted_stray_undated({
        carried: m.grant_carries({
          credential: "sonarr.api_key",
          of: "sonarr",
        }),
        plugin: "comic-shelf",
        capability: "library.read",
      }),
    ]);
  });
});

describe("each credential a plugin asks for and is not granted", () => {
  const unasked = { ...waitingGrant, asks: null };
  const qbittorrent = m.grant_carries({
    credential: "qbittorrent.password",
    of: "qbittorrent",
  });

  it("waits, beside the credential it is of", () => {
    expect(waits(waitingGrant)).toBe(true);
    expect(waits(komgaGrant)).toBe(false);
    expect(grantsOf(webPassword, [komgaGrant, waitingGrant])).toStrictEqual([
      waitingGrant,
    ]);
  });

  it("is each one a reading names, and none where nothing was read", () => {
    expect(waitingIn({ ok: true, value: waiting })).toStrictEqual([
      waitingGrant,
    ]);
    expect(waitingIn({ ok: false, problem: unreachable() })).toStrictEqual([]);
    expect(waitingIn(undefined)).toStrictEqual([]);
  });

  it("names the plugin, its service that asks and what for", () => {
    expect(grantLines(waitingGrant, NONE_CALLED)).toStrictEqual([
      m.credential_waiting_asked({
        plugin: "comic-shelf",
        service: "fetcher",
        capability: "download.torrent",
      }),
    ]);
    expect(grantLines(unasked, NONE_CALLED)).toStrictEqual([
      m.credential_waiting({
        plugin: "comic-shelf",
        capability: "download.torrent",
      }),
    ]);
  });

  it("names the credential and whose it is where it is listed nowhere else", () => {
    expect(strayGrantLines(waitingGrant, NONE_CALLED)).toStrictEqual([
      m.credential_waiting_stray_asked({
        carried: qbittorrent,
        plugin: "comic-shelf",
        service: "fetcher",
        capability: "download.torrent",
      }),
    ]);
    expect(strayGrantLines(unasked, NONE_CALLED)).toStrictEqual([
      m.credential_waiting_stray({
        carried: qbittorrent,
        plugin: "comic-shelf",
        capability: "download.torrent",
      }),
    ]);
  });
});

describe("a grant of the operator's own credential", () => {
  const called = calledIn(yoursInventory);
  const yoursNamed = m.grant_carries_yours({
    credential: "Usenet provider password",
  });
  const why = m.grant_why_yours({ plugin: "nzb-fetch", carried: yoursNamed });

  it("is called by the name the credentials read gives its setting, and by nothing where nothing was read", () => {
    expect(called.get("USENET_PASS")).toBe("Usenet provider password");
    expect(calledBy({ ok: true, value: yoursInventory })).toStrictEqual(called);
    expect(calledBy({ ok: false, problem: unreachable() }).size).toBe(0);
    expect(calledBy(undefined).size).toBe(0);
  });

  it("waits beside it, naming the plugin's service it would be handed to, and says why that service is not handed it", () => {
    expect(grantLines(yoursWaiting, called)).toStrictEqual([
      m.credential_waiting_handed({
        plugin: "nzb-fetch",
        service: "nzbget",
        capability: "download.usenet",
      }),
      why,
    ]);
  });

  it("is said as the operator's own on its own, never with a service's name", () => {
    const lines = strayGrantLines(yoursWaiting, called);
    expect(lines).toStrictEqual([
      m.credential_waiting_stray_handed({
        carried: yoursNamed,
        plugin: "nzb-fetch",
        service: "nzbget",
        capability: "download.usenet",
      }),
      why,
    ]);
    expect(lines.join(" ")).not.toContain("undefined");
  });

  it("waits without a service named, and is granted, as the operator's own by its setting where the read does not list it", () => {
    const indexer = m.grant_carries_yours({ credential: "INDEXER_APIKEY" });
    expect(
      strayGrantLines({ ...yoursWaiting, asks: null }, called),
    ).toStrictEqual([
      m.credential_waiting_stray({
        carried: yoursNamed,
        plugin: "nzb-fetch",
        capability: "download.usenet",
      }),
      why,
    ]);
    expect(strayGrants(yoursInventory)).toStrictEqual([yoursGranted]);
    expect(strayGrantLines(yoursGranted, called)).toStrictEqual([
      m.credential_granted_stray({
        carried: indexer,
        plugin: "nzb-fetch",
        capability: "indexer.search",
        when: whenOf(1_790_000_000),
      }),
    ]);
  });
});
