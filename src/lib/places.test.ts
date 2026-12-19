import { describe, expect, it } from "vitest";
import {
  dashboardAt,
  isDashboardName,
  dashboardPath,
  everyPlace,
  ours,
  pathOf,
  placeAt,
  type Place,
} from "./places";

/** A click as a browser reports one, before any key is held down. */
const pressed = (over: Partial<MouseEvent> = {}): MouseEvent =>
  ({
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    ...over,
  }) as MouseEvent;

describe("pathOf", () => {
  it("puts the overview at the root", () => {
    expect(pathOf("overview")).toBe("/");
  });

  it("gives every other place an address of its own", () => {
    const rest = everyPlace.filter((place) => place !== "overview");
    expect(rest.map(pathOf)).toEqual(rest.map((place) => `/${place}`));
  });

  it("gives no two places the same address", () => {
    expect(new Set(everyPlace.map(pathOf)).size).toBe(everyPlace.length);
  });
});

describe("placeAt", () => {
  it.each(everyPlace)("reads back the address it gives %s", (place) => {
    expect(placeAt(pathOf(place))).toBe(place);
  });

  it("reads an address the binary served with a trailing slash", () => {
    expect(placeAt("/logs/")).toBe("logs");
  });

  // A path naming no screen is the app itself, which opens on the overview.
  it("falls back to the overview for an address it does not know", () => {
    expect(placeAt("/nothing-here")).toBe("overview");
    expect(placeAt("")).toBe("overview");
  });
});

describe("ours", () => {
  it("answers a plain press", () => {
    expect(ours(pressed())).toBe(true);
  });

  // Each of these is the browser being asked for something the page cannot
  // give: a second tab, a window, a saved file, a menu.
  it.each([
    ["a second button", { button: 1 }],
    ["the command key", { metaKey: true }],
    ["the control key", { ctrlKey: true }],
    ["the shift key", { shiftKey: true }],
    ["the option key", { altKey: true }],
  ] as const)("leaves %s to the browser", (_what, held) => {
    expect(ours(pressed(held))).toBe(false);
  });
});

describe("everyPlace", () => {
  it("opens on the overview", () => {
    expect(everyPlace[0]).toBe<Place>("overview");
  });
});

describe("a metrics dashboard's address", () => {
  it("is drawn at /metrics/<name>, among the checks", () => {
    expect(dashboardPath("stack")).toBe("/metrics/stack");
    expect(placeAt(dashboardPath("stack"))).toBe("checks");
  });

  it("reads back the dashboard it names, a name needing escaping included", () => {
    expect(dashboardAt(dashboardPath("stack"))).toBe("stack");
    expect(dashboardAt(dashboardPath("a b/c"))).toBe("a b/c");
    expect(dashboardAt("/metrics/stack/")).toBe("stack");
  });

  it("gives a name that does not unescape as it is written", () => {
    expect(dashboardAt("/metrics/%E0%A4%A")).toBe("%E0%A4%A");
  });

  it.each([
    "/checks",
    "/metrics",
    "/metrics/stack/more",
    "/checks/metrics/stack",
    "/logs/stack",
  ])("names no dashboard at %s", (path) => {
    expect(dashboardAt(path)).toBeUndefined();
  });
});

describe("a name a dashboard can have", () => {
  it.each(["stack", "sonarr", "lazy-librarian", "a", "x".repeat(63)])(
    "is %s",
    (name) => {
      expect(isDashboardName(name)).toBe(true);
    },
  );

  it.each([
    ["..%2F", "../"],
    ["%2E%2E", ".."],
    ["%2F", "/"],
    ["%5C", "\\"],
    ["%3F", "?"],
    ["%23", "#"],
    ["..%2Fapi%2Fsettings", "../api/settings"],
    ["%E0%A4%A", "%E0%A4%A"],
    ["Stack", "Stack"],
    ["-stack", "-stack"],
    ["stack-", "stack-"],
    ["a%20b", "a b"],
    ["x".repeat(64), "x".repeat(64)],
  ])("is not what /metrics/%s names", (segment, name) => {
    expect(dashboardAt(`/metrics/${segment}`)).toBe(name);
    expect(isDashboardName(name)).toBe(false);
  });
});
