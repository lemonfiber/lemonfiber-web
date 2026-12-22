import { describe, expect, it } from "vitest";
import {
  carried,
  NONE_CALLED,
  sameOwner,
  whyWithheld,
  yours,
  type Called,
} from "./whose";
import * as m from "../paraglide/messages.js";

const called: Called = new Map([["USENET_PASS", "Usenet provider password"]]);

const service = {
  plugin: "nzb-fetch",
  credential: "sonarr.api_key",
  owner: "service",
  of: "sonarr",
} as const;

const operator = {
  plugin: "nzb-fetch",
  credential: "USENET_PASS",
  owner: "operator",
} as const;

describe("whose credential a grant carries", () => {
  it("says a service's with that service, by its setting", () => {
    expect(carried(service, called)).toBe(
      m.grant_carries({ credential: "sonarr.api_key", of: "sonarr" }),
    );
  });

  it("says the operator's own as theirs, by the name the credentials read gives it, with no service's name", () => {
    const said = carried(operator, called);
    expect(said).toBe(
      m.grant_carries_yours({ credential: "Usenet provider password" }),
    );
    expect(said).not.toContain("USENET_PASS");
  });

  it("calls the operator's own by its setting where nothing names it", () => {
    expect(carried(operator, NONE_CALLED)).toBe(
      m.grant_carries_yours({ credential: "USENET_PASS" }),
    );
  });

  it("reads a grant that does not say whose as a service's, and says so where it names no service", () => {
    const unsaid = { credential: service.credential, of: service.of };
    expect(yours(unsaid)).toBe(false);
    expect(carried(unsaid, called)).toBe(
      m.grant_carries({ credential: "sonarr.api_key", of: "sonarr" }),
    );
    expect(carried({ ...service, of: null }, called)).toBe(
      m.grant_carries_unnamed({ credential: "sonarr.api_key" }),
    );
  });

  it("says why the plugin's service is not handed the operator's own, and nothing of a service's", () => {
    expect(whyWithheld(operator, called)).toStrictEqual([
      m.grant_why_yours({
        plugin: "nzb-fetch",
        carried: m.grant_carries_yours({
          credential: "Usenet provider password",
        }),
      }),
    ]);
    expect(whyWithheld(service, called)).toStrictEqual([]);
  });

  it("takes two grants as of one owner only where both are the operator's or both are one service's", () => {
    expect(sameOwner(operator, { ...operator, of: null })).toBe(true);
    expect(sameOwner(service, { ...service })).toBe(true);
    expect(sameOwner(service, { ...service, of: "radarr" })).toBe(false);
    expect(
      sameOwner(service, { ...operator, credential: "sonarr.api_key" }),
    ).toBe(false);
  });
});
