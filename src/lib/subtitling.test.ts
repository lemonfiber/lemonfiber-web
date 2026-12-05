import { describe, expect, it } from "vitest";
import {
  changedTheSubtitles,
  everySubtitling,
  givenForSubtitle,
  isSubtitling,
  subtitling,
} from "./subtitling";
import { degraded, wouldFetch } from "../api/subtitles";
import * as m from "../paraglide/messages.js";
import { titleOfDoing } from "./work";

describe("what the subtitles panel asks for", () => {
  it("is the two requests it makes, and nothing else", () => {
    expect(everySubtitling.every(isSubtitling)).toBe(true);
    expect(isSubtitling("run")).toBe(false);
  });

  it("sends each as soon as it is pressed, asking nothing first", () => {
    expect(subtitling.question({ doing: "subtitles-prove" })).toBeUndefined();
    expect(
      subtitling.same(
        { doing: "subtitles-fetch" },
        { doing: "subtitles-fetch" },
      ),
    ).toBe(true);
  });

  it("fetches every missing title with nothing named, and one whole title by its kind and id", () => {
    expect(givenForSubtitle({ doing: "subtitles-fetch" })).toStrictEqual({});
    expect(givenForSubtitle({ doing: "subtitles-prove" })).toStrictEqual({});
    expect(
      givenForSubtitle({
        doing: "subtitles-fetch",
        item: { which: "movies", id: 12 },
      }),
    ).toStrictEqual({ media_type: "movies", item_id: 12 });
  });

  it("heads each record by what it asked", () => {
    expect(titleOfDoing("subtitles-fetch", false)).toBe(
      m.doing_subtitles_fetch_title(),
    );
    expect(titleOfDoing("subtitles-prove", false)).toBe(
      m.doing_subtitles_prove_title(),
    );
  });
});

describe("what changes where finding subtitles stands", () => {
  it("is a fetch or a proof carried out, never a rehearsal or anything else", () => {
    expect(changedTheSubtitles({ kind: "subtitles", report: degraded })).toBe(
      true,
    );
    expect(changedTheSubtitles({ kind: "subtitles", report: wouldFetch })).toBe(
      false,
    );
    expect(changedTheSubtitles({ kind: "unread" })).toBe(false);
  });
});
