import { unreachable } from "@lemonfiber/sdk-ts";
import { describe, expect, it } from "vitest";
import { flagSaid } from "./flagging";
import * as m from "../paraglide/messages.js";
import { askingToTell } from "./untold";

const answered = (flagged: "looking" | "none-placed") =>
  ({
    at: "answered",
    value: { id: "e2", language: "Dutch", flagged, rehearsed: false },
  }) as const;

describe("what a flag of a wrong subtitle came to", () => {
  it("says another is looked for, or that none was placed in that language", () => {
    expect(flagSaid(answered("looking"))).toBe(m.member_subtitle_looking());
    expect(flagSaid(answered("none-placed"))).toBe(m.member_subtitle_none());
  });

  it("keeps lemonfiber's sentence where it turned the flag down", () => {
    expect(
      flagSaid({ at: "declined", said: "That title is not on this shelf" }),
    ).toBe("That title is not on this shelf");
  });

  it("says it could not be passed on where nothing came back to say", () => {
    expect(flagSaid({ at: "unanswered", problem: unreachable() })).toBe(
      askingToTell(m.member_subtitle_unasked()),
    );
    expect(flagSaid({ at: "refused", said: undefined })).toBe(
      askingToTell(m.member_subtitle_unasked()),
    );
  });
});
