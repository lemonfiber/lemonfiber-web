import { describe, expect, it } from "vitest";
import {
  isDecidable,
  isOwnerDecidable,
  isRecipeDecidable,
  isTakingDecidable,
} from "./decided";
import type { PluginInstall, PluginRecipe, PluginTaking } from "./plugged";
import {
  crossing,
  guarding,
  handedYours,
  signIn,
  wouldInstall,
} from "../api/plugs";

describe("whether an act a reading offers can be agreed to", () => {
  it("can where every privileged shape, time and owner is one this console names", () => {
    expect(isTakingDecidable(guarding)).toBe(true);
    expect(isTakingDecidable({ ...guarding, shape: "render" })).toBe(true);
    expect(isRecipeDecidable(signIn)).toBe(true);
    for (const on of ["demand", "claim", "install"] as const) {
      expect(isRecipeDecidable({ ...signIn, on })).toBe(true);
    }
    for (const owner of ["operator", "service", undefined, null] as const) {
      expect(isOwnerDecidable(owner)).toBe(true);
    }
    expect(
      isDecidable({
        ...wouldInstall,
        taking: [guarding],
        granting: [crossing, handedYours],
      }),
    ).toBe(true);
  });

  it("cannot where a shape, a time or an owner is one this console has no word for", () => {
    expect(
      isTakingDecidable({
        ...guarding,
        shape: "gpu",
      } as unknown as PluginTaking),
    ).toBe(false);
    expect(
      isRecipeDecidable({
        ...signIn,
        on: "nightly",
      } as unknown as PluginRecipe),
    ).toBe(false);
    expect(isOwnerDecidable("household" as unknown as "operator")).toBe(false);
  });

  it("cannot agree to an install where any one of them is", () => {
    const install = (over: object): PluginInstall => ({
      ...wouldInstall,
      ...over,
    });
    expect(
      isDecidable(install({ taking: [{ ...guarding, shape: "gpu" }] })),
    ).toBe(false);
    expect(
      isDecidable(
        install({ granting: [crossing, { ...crossing, owner: "household" }] }),
      ),
    ).toBe(false);
    expect(
      isDecidable(
        install({
          would: { ...wouldInstall.would, recipes: [{ ...signIn, on: "x" }] },
        }),
      ),
    ).toBe(false);
    expect(
      isDecidable(install({ would: { ...wouldInstall.would, recipes: null } })),
    ).toBe(true);
  });
});
