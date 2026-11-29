import { describe, expect, it } from "vitest";
import { randomHex } from "./random";

describe("random hexadecimal", () => {
  it("is twice as many characters as the bytes drawn, and differs each time", () => {
    expect(randomHex(16)).toMatch(/^[0-9a-f]{32}$/);
    expect(randomHex(4)).toMatch(/^[0-9a-f]{8}$/);
    expect(randomHex(16)).not.toBe(randomHex(16));
  });
});
