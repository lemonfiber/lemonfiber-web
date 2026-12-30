import { describe, expect, it } from "vitest";
import { backed } from "../api/archived";
import {
  adopted,
  adoptedPartly,
  adoptedUnkept,
  wouldAdopt,
} from "../api/moves";
import { partlyRemoved, removed, surveyed } from "../api/removals";
import { linesOf, type Came } from "./came";
import type { Uninstalled } from "./removed";
import { unkeptBy } from "./unkept";
import { readingOf } from "./work";
import * as m from "../paraglide/messages.js";

/** A removal that went through without a backup of what it destroyed. */
function unkept(report: Uninstalled): Uninstalled {
  const { removal } = report;
  if (removal.state !== "complete" && removal.state !== "partial")
    return report;
  return { ...report, removal: { ...removal, not_backed_up: true } };
}

/** How a record of finished work that came to `came` reads. */
function reads(came: Came): ReturnType<typeof readingOf> {
  return readingOf({
    at: "done",
    id: "1",
    doing: "backup",
    scoped: false,
    given: {},
    job: undefined,
    came,
  });
}

const parts = "sonarr, radarr";
const short = { ...backed, missing: ["sonarr", "radarr"] };

describe("a backup that holds nothing of some part", () => {
  it.each<[string, Came, string, string]>([
    [
      "a backup",
      { kind: "backup", report: short },
      m.eyebrow_unkept(),
      m.unkept_parts({ parts }),
    ],
    [
      "a setup taken over with one path left out",
      { kind: "adoption", report: adoptedPartly },
      m.eyebrow_unkept(),
      m.unkept_parts({ parts: "/srv/radarr" }),
    ],
    [
      "a setup taken over with no backup",
      { kind: "adoption", report: adoptedUnkept },
      m.eyebrow_unkept_none(),
      m.unkept_none_of({ parts: "/srv/sonarr, /srv/radarr" }),
    ],
    [
      "a setup taken over that kept nothing to back up",
      { kind: "adoption", report: { ...adoptedUnkept, not_backed_up: [] } },
      m.eyebrow_unkept_none(),
      m.unkept_none(),
    ],
    [
      "a removal",
      { kind: "uninstall", report: unkept(removed) },
      m.eyebrow_unkept_none(),
      m.unkept_none(),
    ],
  ])("is said of %s, which is not finished", (_, came, eyebrow, prose) => {
    expect(reads(came)).toStrictEqual({ state: "part", eyebrow, prose });
    expect(linesOf(came)).toContain(prose);
  });

  it("stands below a removal that left something behind, which is headed as not all done", () => {
    const came: Came = { kind: "uninstall", report: unkept(partlyRemoved) };
    expect(reads(came)).toStrictEqual({
      state: "stopped",
      eyebrow: m.eyebrow_failed_part(),
      prose: m.work_failed_part(),
    });
    expect(linesOf(came)).toContain(m.unkept_none());
  });

  it.each<[string, Came]>([
    ["a backup that holds it all", { kind: "backup", report: backed }],
    [
      "a rehearsed backup",
      { kind: "backup", report: { ...short, rehearsed: true } },
    ],
    ["a setup taken over whole", { kind: "adoption", report: adopted }],
    ["a setup not taken over", { kind: "adoption", report: wouldAdopt }],
    ["a removal", { kind: "uninstall", report: removed }],
    ["a listing", { kind: "uninstall", report: surveyed }],
    ["anything else", { kind: "unread" }],
  ])("is not said of %s", (_, came) => {
    expect(unkeptBy(came)).toBeUndefined();
    expect(reads(came).eyebrow).toBe(m.eyebrow_finished());
  });

  it("is what a rehearsed backup would leave out", () => {
    const lines = linesOf({
      kind: "backup",
      report: { ...short, rehearsed: true },
    });
    expect(lines).toContain(m.unkept_would({ parts }));
    expect(lines).not.toContain(m.unkept_parts({ parts }));
  });
});

describe("a setup taken over", () => {
  it("no longer names what to back up first, nor says it is done with a path left out", () => {
    const lines = linesOf({ kind: "adoption", report: adoptedPartly });
    expect(lines).toContain(m.move_applied_unkept());
    expect(lines).not.toContain(m.move_applied());
    expect(lines).not.toContain(
      m.move_back_up({ paths: "/srv/sonarr, /srv/radarr" }),
    );
  });
});
