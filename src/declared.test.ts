import { API_VERSION } from "@lemonfiber/sdk-ts";
import { describe, expect, it } from "vitest";
import { declared } from "./declared";

describe("what the built app declares beside it", () => {
  it("is the wire version the client speaks, which the binary holds the build to", () => {
    expect(JSON.parse(declared())).toEqual({ api_version: API_VERSION });
  });
});
