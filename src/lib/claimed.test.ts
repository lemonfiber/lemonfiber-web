import { describe, expect, it } from "vitest";
import type { PluginProving, Wiring } from "@lemonfiber/sdk-ts/contract";
import { claimLines, firstStartLines, unstoppedLines } from "./claimed";
import { proofLines } from "./proving";
import * as m from "../paraglide/messages.js";

/** A claim a start asked, that somebody else holds the part it asked of. */
const refused: Wiring = {
  connection: "Plex into lemonfiber",
  severity: { severity: "informational" },
  state: { state: "refused", reason: "somebody else holds this server" },
};

/** A proof owed a service a start started, and what asking it came to. */
const proof: PluginProving = {
  asks: "library.list",
  establishes: "It lists the library it serves.",
  proof: "lists-the-library",
  why: "A server that lists nothing serves nothing.",
  came_to: { outcome: "passed" },
};

describe("what the first start of a service came to", () => {
  it("says nothing where a start asked no claim and owed no proof", () => {
    expect(firstStartLines({})).toStrictEqual([]);
    expect(
      firstStartLines({
        claimed: [],
        unclaimed: [],
        unchecked: [],
        proved: [],
        stopped: [],
        unasked: null,
        unstopped: [],
      }),
    ).toStrictEqual([]);
  });

  it("says each claim it asked under a line of its own, as a seed says a connection", () => {
    expect(firstStartLines({ claimed: [refused] })).toStrictEqual([
      m.came_claims(),
      m.came_wiring_refused({
        connection: "Plex into lemonfiber",
        reason: "somebody else holds this server",
      }),
    ]);
  });

  it("names each part it could not claim, with the adapter asked where there was one, and says it stopped them again", () => {
    expect(
      firstStartLines({
        unclaimed: [
          { service: "plex", adapter: "plex-claim", why: "open still" },
          {
            service: "jellyfin",
            adapter: null,
            why: "the record could not be read",
          },
        ],
      }),
    ).toStrictEqual([
      m.came_unclaimed_by({
        service: "plex",
        adapter: "plex-claim",
        why: "open still",
      }),
      m.came_unclaimed({
        service: "jellyfin",
        why: "the record could not be read",
      }),
      m.came_unclaimed_stopped({ names: "plex, jellyfin" }),
    ]);
  });

  it("does not say a part it could not stop again was stopped, and says why it is still running", () => {
    expect(
      firstStartLines({
        unclaimed: [{ service: "plex", why: "open still" }],
        unstopped: [{ service: "plex", because: "the engine did not answer" }],
      }),
    ).toStrictEqual([
      m.came_unclaimed({ service: "plex", why: "open still" }),
      m.came_unstopped({
        service: "plex",
        because: "the engine did not answer",
      }),
    ]);
  });

  it("says each part left running because who holds it could not be checked", () => {
    expect(
      firstStartLines({
        unchecked: [
          { service: "plex", adapter: "plex-claim", why: "it did not answer" },
        ],
      }),
    ).toStrictEqual([
      m.came_unchecked({
        service: "plex",
        adapter: "plex-claim",
        why: "it did not answer",
      }),
    ]);
  });

  it("says each proof owed a service it started, every service a proof did not hold for, and why the proofs could not be asked", () => {
    expect(
      firstStartLines({
        proved: [proof],
        stopped: ["tdarr", "tdarr-node"],
        unasked: "the record of proofs could not be kept",
      }),
    ).toStrictEqual([
      ...proofLines(proof),
      m.came_proof_stopped({ names: "tdarr, tdarr-node" }),
      m.came_proofs_unasked({ why: "the record of proofs could not be kept" }),
    ]);
  });
});

describe("what a setting changed or a secret entered says of its claims", () => {
  it("says each claim it asked, and each part it left running unchecked", () => {
    expect(
      claimLines(
        [refused],
        [{ service: "plex", adapter: "plex-claim", why: "it did not answer" }],
      ),
    ).toStrictEqual([
      m.came_claims(),
      m.came_wiring_refused({
        connection: "Plex into lemonfiber",
        reason: "somebody else holds this server",
      }),
      m.came_unchecked({
        service: "plex",
        adapter: "plex-claim",
        why: "it did not answer",
      }),
    ]);
  });

  it("says nothing where it asked no claim", () => {
    expect(claimLines([], [])).toStrictEqual([]);
  });
});

describe("what a seed or a reset could not stop again", () => {
  it("says each service still running, with why", () => {
    expect(
      unstoppedLines([
        { service: "plex", because: "the engine did not answer" },
      ]),
    ).toStrictEqual([
      m.came_unstopped({
        service: "plex",
        because: "the engine did not answer",
      }),
    ]);
  });
});
