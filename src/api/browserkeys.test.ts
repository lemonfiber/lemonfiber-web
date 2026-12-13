import { describe, expect, it } from "vitest";
import { importingOf, provingOf, registeringOf } from "./browserkeys";
import type { Authenticating } from "./webauthn";
import type { Reaching } from "./asking";

/** A run no client can be opened for. */
const unreachable: Reaching = {
  at: "not an address",
  token: "key",
  sending: () => Promise.reject(new Error("never sent")),
  fetching: () => Promise.reject(new Error("never fetched")),
};

/** An authenticator nothing should ask. */
const unasked: Authenticating = {
  create: () => Promise.reject(new Error("never asked")),
  get: () => Promise.reject(new Error("never asked")),
};

const mint = {
  name: "home",
  scope: "read",
  purpose: "home-assistant",
} as const;

describe("asking about this browser's key", () => {
  it("answers why where no client can be opened, asking the authenticator nothing", async () => {
    const answers = await Promise.all([
      registeringOf(unreachable, unasked, "localhost", "yubikey", "pw"),
      importingOf(unreachable, "eyJ.blob.sig", "pw"),
      provingOf(
        unreachable,
        unasked,
        "localhost",
        { name: "yubikey", credential: "Y3JlZA" },
        mint,
        false,
      ),
    ]);
    for (const answer of answers) {
      expect(answer.ok).toBe(false);
      expect(answer).toHaveProperty("problem");
    }
  });
});
