import { describe, expect, it } from "vitest";
import { substitutedLines } from "./substituted";
import { listed } from "./listed";
import { filled, wouldFill, wouldLeave } from "../api/substitutions";
import * as m from "../paraglide/messages.js";
import { NONE_CALLED } from "./whose";
import { overlaid } from "../api/overlays";
import { unvettedLines } from "./unvetted";
import { endedLines } from "./ended";
import { endedCarried } from "../api/plugs";

describe("what choosing a filler would come to", () => {
  it("says what would fill it, that nothing does now, what asks, the setting and the reason", () => {
    expect(substitutedLines(wouldFill, NONE_CALLED)).toStrictEqual([
      m.fill_would({ capability: "requests", service: "jellyseerr" }),
      m.fill_was_nothing(),
      m.fill_asked_by({ services: "jellyfin" }),
      m.fill_setting({ setting: "wiring.requests = jellyseerr" }),
      m.fill_why({ why: "Jellyseerr knows the household." }),
    ]);
  });

  it("names what it takes the place of, and everything it would leave unfilled", () => {
    expect(substitutedLines(wouldLeave, NONE_CALLED)).toStrictEqual([
      m.fill_would({ capability: "subtitles", service: "subgen" }),
      m.fill_was({ service: "bazarr" }),
      m.fill_leaves({ by: "sonarr", capability: "subtitle-hints" }),
      m.fill_leaves_behind({
        said: "Its list of wanted subtitles",
        capability: "subtitles",
      }),
      m.fill_starts({ services: "Subgen" }),
      m.fill_stops({ services: "Bazarr" }),
      m.fill_setting({ setting: "wiring.subtitles = subgen" }),
    ]);
  });

  it("says what the choice means for inviting and signing in, in lemonfiber's words", () => {
    const signing = "Plex signs people in itself, so nobody can be invited.";
    expect(
      substitutedLines({ ...wouldFill, signing_in: signing }, NONE_CALLED),
    ).toContain(signing);
  });

  it("says what the same choice fills as well, and by whom", () => {
    const report = {
      ...wouldFill,
      substitution: {
        ...wouldFill.substitution,
        along: [
          { capability: "identity.source", called: "Emby", was: "jellyfin" },
        ],
      },
    };
    const also = { capability: "identity.source", called: "Emby" };
    expect(substitutedLines(report, NONE_CALLED)).toContain(m.fill_along(also));
    expect(
      substitutedLines({ ...report, applied: true }, NONE_CALLED),
    ).toContain(m.fill_along_did(also));
  });

  it("says which parts are created again before they start", () => {
    const created_again = [{ service: "bazarr", running: false }];
    expect(
      substitutedLines({ ...wouldFill, created_again }, NONE_CALLED),
    ).toContain(m.again_would({ services: "bazarr" }));
    expect(
      substitutedLines(
        { ...wouldFill, applied: true, created_again },
        NONE_CALLED,
      ),
    ).toContain(m.again_did({ services: "bazarr" }));
  });

  it("names a part it could not stop or start, and why", () => {
    const unran = {
      ...wouldLeave,
      applied: true,
      rehearsed: false,
      unran: [{ service: "bazarr", because: "the engine refused" }],
    };
    expect(substitutedLines(unran, NONE_CALLED)).toContain(
      m.fill_unran({ service: "bazarr", because: "the engine refused" }),
    );
  });

  it("names the operator's own overlay last, where it changes a service", () => {
    expect(
      substitutedLines(
        {
          ...wouldLeave,
          unvetted: overlaid,
        },
        NONE_CALLED,
      ).at(-1),
    ).toBe(unvettedLines(overlaid)[0]);
  });

  it("says it in the past once written", () => {
    expect(substitutedLines(filled, NONE_CALLED)[0]).toBe(
      m.fill_did({ capability: "requests", service: "jellyseerr" }),
    );
    const left = { ...wouldLeave, applied: true, rehearsed: false };
    expect(substitutedLines(left, NONE_CALLED)).toContain(
      m.fill_left({ by: "sonarr", capability: "subtitle-hints" }),
    );
    expect(substitutedLines(left, NONE_CALLED)).toContain(
      m.fill_left_behind({
        said: "Its list of wanted subtitles",
        capability: "subtitles",
      }),
    );
    expect(substitutedLines(left, NONE_CALLED)).toContain(
      m.fill_started({ services: "Subgen" }),
    );
    expect(substitutedLines(left, NONE_CALLED)).toContain(
      m.fill_stopped({ services: "Bazarr" }),
    );
  });

  it("says no reason where an empty one was kept", () => {
    const unsaid = {
      ...wouldFill,
      substitution: { ...wouldFill.substitution, why: "" },
    };
    expect(substitutedLines(unsaid, NONE_CALLED)).not.toContain(
      m.fill_why({ why: "" }),
    );
  });
});

describe("each grant a choice of filler ends", () => {
  it("is named as it would end, then as ended once the choice is written", () => {
    const ending = { ...wouldLeave, ended: [endedCarried] };
    expect(substitutedLines(ending, NONE_CALLED)).toContain(
      endedLines([endedCarried], false, NONE_CALLED).at(0),
    );
    expect(
      substitutedLines(
        { ...ending, applied: true, rehearsed: false },
        NONE_CALLED,
      ),
    ).toStrictEqual(
      expect.arrayContaining([
        ...endedLines([endedCarried], true, NONE_CALLED),
      ]),
    );
  });
});

describe("each other service a choice stops and starts again", () => {
  it("is named before the choice and after it, and nothing where there is none", () => {
    const restarts = ["seerr", "door"];
    const services = listed(restarts);
    expect(substitutedLines({ ...wouldFill, restarts }, NONE_CALLED)).toContain(
      m.fill_restarts({ services }),
    );
    expect(substitutedLines({ ...filled, restarts }, NONE_CALLED)).toContain(
      m.fill_restarted({ services }),
    );
    expect(substitutedLines(wouldFill, NONE_CALLED).join("\n")).not.toContain(
      "start again",
    );
  });
});
