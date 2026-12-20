import { describe, expect, it } from "vitest";
import { keptOf } from "./errands";

describe("what a record keeps of what was sent", () => {
  it("is everything but the values given for a recipe's inputs", () => {
    expect(
      keptOf("plugin-run", {
        plugin: "subtitle-fetch",
        recipe: "refresh",
        offer: "plugin-run:3c4d",
        inputs: ["account=household"],
      }),
    ).toStrictEqual({
      plugin: "subtitle-fetch",
      recipe: "refresh",
      offer: "plugin-run:3c4d",
    });
  });

  it("is everything but the operator password given with a yes", () => {
    expect(
      keptOf("plugin-install", {
        offer: "c2d3b1eb",
        password: "correct horse battery",
      }),
    ).toStrictEqual({ offer: "c2d3b1eb" });
  });

  it("is all of it where no input was given", () => {
    const given = { plugin: "subtitle-fetch" };
    expect(keptOf("plugin-install", given)).toBe(given);
  });

  it("is the secret entered, without the value it was entered with", () => {
    expect(
      keptOf("settings-secret", {
        secret: "gluetun:wireguard-key",
        value: "an-example-key",
      }),
    ).toStrictEqual({ secret: "gluetun:wireguard-key" });
  });

  it("is the value a setting is changed to, which is no secret", () => {
    const given = { key: "LEMONFIBER_DOMAIN", value: "media.example.com" };
    expect(keptOf("config-set", given)).toBe(given);
  });
});
