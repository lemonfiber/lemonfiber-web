import { unreachable } from "@lemonfiber/sdk-ts";
import { describe, expect, it } from "vitest";
import {
  grantLine,
  grantsOf,
  heldLines,
  strayGrantLine,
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
} from "../api/credentials";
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
    expect(grantLine(komgaGrant)).toBe(
      m.credential_granted({
        plugin: "comic-shelf",
        capability: "library.read",
        when: whenOf(1_790_000_000),
      }),
    );
  });

  it("is still drawn where its credential is listed nowhere, naming the credential and whose it is", () => {
    const strayed = { ...inventory, grants: [komgaGrant, elsewhere] };
    expect(strayGrants(strayed)).toStrictEqual([elsewhere]);
    expect(strayGrantLine(elsewhere)).toBe(
      m.credential_granted_stray({
        credential: "sonarr.api_key",
        of: "sonarr",
        plugin: "comic-shelf",
        capability: "library.read",
        when: whenOf(1_790_000_000),
      }),
    );
  });

  it("says the record does not say when a grant was approved, where it does not", () => {
    expect(grantLine({ ...komgaGrant, at: null })).toBe(
      m.credential_granted_undated({
        plugin: "comic-shelf",
        capability: "library.read",
      }),
    );
    expect(strayGrantLine({ ...elsewhere, at: null })).toBe(
      m.credential_granted_stray_undated({
        credential: "sonarr.api_key",
        of: "sonarr",
        plugin: "comic-shelf",
        capability: "library.read",
      }),
    );
  });
});

describe("each credential a plugin asks for and is not granted", () => {
  const unasked = { ...waitingGrant, asks: null };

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
    expect(grantLine(waitingGrant)).toBe(
      m.credential_waiting_asked({
        plugin: "comic-shelf",
        service: "fetcher",
        capability: "download.torrent",
      }),
    );
    expect(grantLine(unasked)).toBe(
      m.credential_waiting({
        plugin: "comic-shelf",
        capability: "download.torrent",
      }),
    );
  });

  it("names the credential and whose it is where it is listed nowhere else", () => {
    expect(strayGrantLine(waitingGrant)).toBe(
      m.credential_waiting_stray_asked({
        credential: "qbittorrent.password",
        of: "qbittorrent",
        plugin: "comic-shelf",
        service: "fetcher",
        capability: "download.torrent",
      }),
    );
    expect(strayGrantLine(unasked)).toBe(
      m.credential_waiting_stray({
        credential: "qbittorrent.password",
        of: "qbittorrent",
        plugin: "comic-shelf",
        capability: "download.torrent",
      }),
    );
  });
});
