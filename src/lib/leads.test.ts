import { describe, expect, it } from "vitest";
import { plugins } from "../api/installs";
import {
  installed,
  wouldInstall,
  wouldInstallStandingBy,
  wouldUpdate,
} from "../api/plugs";
import { filled, wouldFill } from "../api/substitutions";
import type { Came } from "./came";
import { leadsAfter, leadsBefore } from "./leads";
import type { PluginInstall } from "./plugged";
import type { Work } from "./work";
import * as m from "../paraglide/messages.js";

/** Work that came to `came`. */
const done = (came: Came): Work => ({
  id: "1",
  doing: "plugin-install",
  scoped: false,
  given: {},
  at: "done",
  job: undefined,
  came,
});
const answered = (install: PluginInstall): Work =>
  done({ kind: "plugins", report: { ...plugins, install } });

const contested = { capability: "subtitles", by: "jellyfin" };
const candidates = [
  { service: "bazarr", called: "Bazarr" },
  { service: "subfetch", called: "Subtitle Fetch" },
];

describe("what an install changes about who fills what", () => {
  it("names who fills a contested capability now, that it stops being asked, and who then reaches nothing", () => {
    expect(leadsBefore(wouldInstall)).toStrictEqual([
      {
        capability: "subtitles",
        lines: [
          m.lead_stops_being_asked({ ...contested, called: "Bazarr" }),
          m.lead_contested(contested),
        ],
        candidates,
      },
    ]);
  });

  it("names every service that asks for one contested capability under one choice", () => {
    const [ask] = wouldInstall.contests;
    const contests =
      ask === undefined ? [] : [ask, { ...ask, by: "plex", now: null }];
    const [lead, ...rest] = leadsBefore({ ...wouldInstall, contests });
    expect(rest).toStrictEqual([]);
    expect(lead?.lines).toStrictEqual([
      m.lead_stops_being_asked({ ...contested, called: "Bazarr" }),
      m.lead_contested(contested),
      m.lead_contested({ ...contested, by: "plex" }),
    ]);
  });

  it("names both sides of a capability another service goes on filling, and one that does not run", () => {
    const capability = "transcripts";
    const [lead] = leadsBefore(wouldInstallStandingBy);
    expect(lead).toStrictEqual({
      capability,
      lines: [
        m.lead_stands({ capability, called: "Whisper" }),
        m.lead_waits({ capability, called: "Subtitle Fetch" }),
        m.lead_not_running({ capability, called: "Whisper" }),
      ],
      candidates: [{ service: "subfetch", called: "Subtitle Fetch" }],
    });
  });

  it("says of a filler that goes on as it was last told that it takes no change, and not that it stops", () => {
    const contests = wouldInstall.contests.map((one) => ({
      ...one,
      goes_on: true,
    }));
    const goingOn = [m.lead_goes_on({ ...contested, called: "Bazarr" })];
    expect(leadsBefore({ ...wouldInstall, contests })[0]?.lines).toStrictEqual(
      goingOn,
    );
    expect(
      leadsAfter(answered({ ...installed, contests }), [])[0]?.lines,
    ).toStrictEqual(goingOn);
  });

  it("says nothing of whether it runs where the stack does not", () => {
    const standing_by = wouldInstallStandingBy.standing_by.map((one) => ({
      ...one,
      running: null,
    }));
    expect(
      leadsBefore({ ...wouldInstallStandingBy, standing_by })[0]?.lines,
    ).toHaveLength(2);
  });
});

describe("the choices an install leaves to be made", () => {
  it("are those of one that was written, without what stopped being asked", () => {
    expect(leadsAfter(answered(installed), [])).toStrictEqual([
      {
        capability: "subtitles",
        lines: [m.lead_contested(contested)],
        candidates,
      },
    ]);
  });

  it("are those of an update that was written as well", () => {
    const updated = done({
      kind: "plugins",
      report: { ...plugins, update: { ...wouldUpdate, install: installed } },
    });
    expect(leadsAfter(updated, [])).toHaveLength(1);
  });

  it("are none of a reading, of anything else, or of work not done", () => {
    expect(leadsAfter(answered(wouldInstall), [])).toStrictEqual([]);
    expect(
      leadsAfter(done({ kind: "plugins", report: plugins }), []),
    ).toStrictEqual([]);
    expect(leadsAfter(done({ kind: "unread" }), [])).toStrictEqual([]);
    expect(
      leadsAfter(
        {
          id: "1",
          doing: "plugin-install",
          scoped: false,
          given: {},
          at: "under-way",
          job: "9",
        },
        [],
      ),
    ).toStrictEqual([]);
  });

  it("go once their choice is made, and not for one only read or for another", () => {
    const chosen = (report: typeof filled, capability: string) =>
      done({
        kind: "substitution",
        report: {
          ...report,
          substitution: { ...report.substitution, capability },
        },
      });
    const install = answered(installed);
    expect(leadsAfter(install, [chosen(filled, "subtitles")])).toStrictEqual(
      [],
    );
    for (const one of [
      chosen(wouldFill, "subtitles"),
      chosen(filled, "requests"),
      done({ kind: "unread" }),
    ]) {
      expect(leadsAfter(install, [one])).toHaveLength(1);
    }
  });
});
