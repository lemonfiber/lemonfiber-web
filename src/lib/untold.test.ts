import { describe, expect, it } from "vitest";
import {
  malformed,
  refusalIn,
  unreachable,
  type Problem,
} from "@lemonfiber/sdk-ts";
import { askingToTell, whyNothing } from "./untold";

const otherwise = "The guide could not be read just now.";
const asked = `${otherwise} Please tell whoever runs the house.`;

describe("why an answer holds nothing to show", () => {
  it("is lemonfiber's own sentence where it turned the ask down", () => {
    expect(
      whyNothing({ at: "declined", said: "Not for this account." }, otherwise),
    ).toBe("Not for this account.");
  });

  it.each([
    "This isn't working right now, and whoever runs the house has been told.",
    "This isn't working right now, and whoever runs the house doesn't know yet, so please tell them.",
  ])("is lemonfiber's own sentence where it failed: %s", (said) => {
    const problem = { ...unreachable(), code: "API-1", message: said } as const;
    expect(
      whyNothing(
        { at: "unanswered", problem: problem as unknown as Problem },
        otherwise,
      ),
    ).toBe(said);
  });

  it.each([
    ["no answer came", unreachable()],
    ["the answer could not be read", malformed()],
    ["something else answered", refusalIn(502, "<html>Bad gateway</html>")],
  ])("asks them to tell whoever runs the house where %s", (_, problem) => {
    const said = whyNothing({ at: "unanswered", problem }, otherwise);
    expect(said).toBe(asked);
    expect(said).not.toContain("has been told");
  });

  it("asks the same where nothing was answered at all", () => {
    expect(whyNothing(undefined, otherwise)).toBe(askingToTell(otherwise));
  });
});
