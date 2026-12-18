import { describe, expect, it } from "vitest";
import { substitutedLines } from "./substituted";
import { filled, wouldFill, wouldLeave } from "../api/substitutions";
import * as m from "../paraglide/messages.js";
import { overlaid } from "../api/overlays";
import { unvettedLines } from "./unvetted";
import { endedLines } from "./ended";
import { endedCarried } from "../api/plugs";

describe("what choosing a filler would come to", () => {
  it("says what would fill it, that nothing does now, what asks, the setting and the reason", () => {
    expect(substitutedLines(wouldFill)).toStrictEqual([
      m.fill_would({ capability: "requests", service: "jellyseerr" }),
      m.fill_was_nothing(),
      m.fill_asked_by({ services: "jellyfin" }),
      m.fill_setting({ setting: "wiring.requests = jellyseerr" }),
      m.fill_why({ why: "Jellyseerr knows the household." }),
    ]);
  });

  it("names what it takes the place of, and everything it would leave unfilled", () => {
    expect(substitutedLines(wouldLeave)).toStrictEqual([
      m.fill_would({ capability: "subtitles", service: "subgen" }),
      m.fill_was({ service: "bazarr" }),
      m.fill_leaves({ by: "sonarr", capability: "subtitle-hints" }),
      m.fill_leaves_behind({
        said: "Its list of wanted subtitles",
        capability: "subtitles",
      }),
      m.fill_starts({ services: "subgen" }),
      m.fill_stops({ services: "bazarr" }),
      m.fill_setting({ setting: "wiring.subtitles = subgen" }),
    ]);
  });

  it("names a part it could not stop or start, and why", () => {
    const unran = {
      ...wouldLeave,
      applied: true,
      rehearsed: false,
      unran: [{ service: "bazarr", because: "the engine refused" }],
    };
    expect(substitutedLines(unran)).toContain(
      m.fill_unran({ service: "bazarr", because: "the engine refused" }),
    );
  });

  it("names the operator's own overlay last, where it changes a service", () => {
    expect(
      substitutedLines({
        ...wouldLeave,
        unvetted: overlaid,
      }).at(-1),
    ).toBe(unvettedLines(overlaid)[0]);
  });

  it("says it in the past once written", () => {
    expect(substitutedLines(filled)[0]).toBe(
      m.fill_did({ capability: "requests", service: "jellyseerr" }),
    );
    const left = { ...wouldLeave, applied: true, rehearsed: false };
    expect(substitutedLines(left)).toContain(
      m.fill_left({ by: "sonarr", capability: "subtitle-hints" }),
    );
    expect(substitutedLines(left)).toContain(
      m.fill_left_behind({
        said: "Its list of wanted subtitles",
        capability: "subtitles",
      }),
    );
    expect(substitutedLines(left)).toContain(
      m.fill_started({ services: "subgen" }),
    );
    expect(substitutedLines(left)).toContain(
      m.fill_stopped({ services: "bazarr" }),
    );
  });

  it("says no reason where an empty one was kept", () => {
    const unsaid = {
      ...wouldFill,
      substitution: { ...wouldFill.substitution, why: "" },
    };
    expect(substitutedLines(unsaid)).not.toContain(m.fill_why({ why: "" }));
  });
});

describe("each grant a choice of filler ends", () => {
  it("is named as it would end, then as ended once the choice is written", () => {
    const ending = { ...wouldLeave, ended: [endedCarried] };
    expect(substitutedLines(ending)).toContain(
      endedLines([endedCarried], false).at(0),
    );
    expect(
      substitutedLines({ ...ending, applied: true, rehearsed: false }),
    ).toStrictEqual(
      expect.arrayContaining([...endedLines([endedCarried], true)]),
    );
  });
});
