import { describe, expect, it } from "vitest";
import { placeChangedBy, placeReadAgain, placeToRead } from "./rereading";
import type { Work } from "./work";
import { enteredKey } from "../api/entered";
import { forgotten, guardKept, hosted, removed } from "../api/removals";
import { reclaimedRoom } from "../api/spaces";
import { applied } from "../api/cleanups";
import { filled } from "../api/substitutions";
import { adopted } from "../api/moves";
import { revokedGrant, wouldRevoke } from "../api/credentials";
import { madeClear, wouldSet } from "../api/values";
import { fetchedAll, wouldFetch } from "../api/subtitles";

describe("which screen a finished piece of work changed", () => {
  it("is the disk for anything taken off it", () => {
    expect(placeChangedBy({ kind: "stored", report: forgotten })).toBe(
      "storage",
    );
    expect(placeChangedBy({ kind: "uninstall", report: removed })).toBe(
      "storage",
    );
    expect(placeChangedBy({ kind: "space", report: reclaimedRoom })).toBe(
      "storage",
    );
    expect(placeChangedBy({ kind: "cleanup", report: applied })).toBe(
      "storage",
    );
  });

  it("is the settings for a service chosen to fill a capability", () => {
    expect(placeChangedBy({ kind: "substitution", report: filled })).toBe(
      "settings",
    );
  });

  it("is the settings for a grant ended, and none for its reading", () => {
    expect(placeChangedBy({ kind: "credentials", report: revokedGrant })).toBe(
      "settings",
    );
    expect(
      placeChangedBy({ kind: "credentials", report: wouldRevoke }),
    ).toBeUndefined();
  });

  it("is the settings for subtitles fetched or proved, and none for a rehearsal", () => {
    expect(placeChangedBy({ kind: "subtitles", report: fetchedAll })).toBe(
      "settings",
    );
    expect(
      placeChangedBy({ kind: "subtitles", report: wouldFetch }),
    ).toBeUndefined();
  });

  it("is the settings for a setting moved or cleared, and none for its reading", () => {
    expect(placeChangedBy({ kind: "settings", report: madeClear })).toBe(
      "settings",
    );
    expect(
      placeChangedBy({ kind: "settings", report: wouldSet }),
    ).toBeUndefined();
  });

  it("is the checks for an act on a setup already here, once done", () => {
    expect(placeChangedBy({ kind: "adoption", report: adopted })).toBe(
      "checks",
    );
  });

  it("is the overview for a command kept running or taken back", () => {
    expect(placeChangedBy({ kind: "hosting", report: guardKept })).toBe(
      "overview",
    );
  });

  it("is none for a reading, or for what this page does not read", () => {
    expect(placeChangedBy({ kind: "hosting", report: hosted })).toBeUndefined();
    expect(placeChangedBy({ kind: "unread" })).toBeUndefined();
  });
});

describe("which screen is read again once a piece of work ended", () => {
  it("is the one a secret was entered on, where it lists the services held back", () => {
    const entered = { kind: "settings", report: enteredKey } as const;
    expect(placeReadAgain(entered, "overview")).toBe("overview");
    expect(placeReadAgain(entered, "settings")).toBe("settings");
  });

  it("is none for a secret entered elsewhere, which is read on the way in", () => {
    expect(
      placeReadAgain({ kind: "settings", report: enteredKey }, "storage"),
    ).toBeUndefined();
  });

  it("is the screen whose reading anything else changed", () => {
    expect(
      placeReadAgain({ kind: "settings", report: madeClear }, "overview"),
    ).toBe("settings");
  });
});

describe("which screen a piece of work that ended is read again for", () => {
  const refused = (doing: Work["doing"]): Work => ({
    id: "1",
    doing,
    scoped: false,
    given: {},
    at: "declined",
    said: "Not now.",
  });

  it("is the one its answer changed", () => {
    const came = { kind: "stored", report: forgotten } as const;
    const done: Work = {
      id: "2",
      doing: "forget",
      scoped: false,
      given: {},
      at: "done",
      job: undefined,
      came,
    };
    expect(placeToRead(done, "overview")).toBe("storage");
  });

  it("is the disk or the household where a refusal may have left it changed, and none otherwise", () => {
    expect(placeToRead(refused("cleanup-apply"), "overview")).toBe("storage");
    expect(placeToRead(refused("reissue"), "overview")).toBe("requests");
    expect(placeToRead(refused("invite"), "overview")).toBeUndefined();
  });
});
