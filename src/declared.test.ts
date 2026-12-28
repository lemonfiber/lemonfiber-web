import { API_VERSION, CONTRACT_DIGEST } from "@lemonfiber/sdk-ts";
import { describe, expect, it } from "vitest";
import { declared } from "./declared";

describe("what the built app declares beside it", () => {
  it("is the wire version the client speaks and the contract it was generated from, and no more", () => {
    expect(JSON.parse(declared())).toEqual({
      api_version: API_VERSION,
      contract: CONTRACT_DIGEST,
    });
  });

  it("names the contract by a whole digest", () => {
    expect(CONTRACT_DIGEST).toMatch(/^sha256:[0-9a-f]{64}$/);
  });
});
