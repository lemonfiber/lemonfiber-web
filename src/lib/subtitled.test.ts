import type { Unlisted } from "@lemonfiber/sdk-ts/contract";
import { describe, expect, it } from "vitest";
import {
  fetchableAlone,
  finderLine,
  itemName,
  lacksLine,
  languagesLine,
  providerLine,
  providerLines,
  subtitlesLines,
  type Subtitles,
} from "./subtitled";
import {
  degraded,
  fetchedAll,
  proved,
  provedNow,
  unfound,
  untold,
  wouldFetch,
} from "../api/subtitles";
import { whenOf } from "./instant";
import * as m from "../paraglide/messages.js";

const AGAINST = "a test fetch for an item a watched curator holds a file of";

describe("where finding subtitles stands, told", () => {
  it("has words of its own for each state the finder can be in", () => {
    expect(
      (
        [
          "unconfigured",
          "no-profile",
          "unproven",
          "ready",
          "fetching",
          "complete",
          "degraded",
        ] as const
      ).map(finderLine),
    ).toStrictEqual([
      m.subtitles_unconfigured(),
      m.subtitles_no_profile(),
      m.subtitles_unproven(),
      m.subtitles_ready(),
      m.subtitles_fetching(),
      m.subtitles_complete(),
      m.subtitles_degraded(),
    ]);
    expect(finderLine("later" as Subtitles["state"])).toBe(m.subtitles_other());
  });

  it("lists the languages looked for in the order they are wanted, or says none is", () => {
    expect(languagesLine(degraded.languages)).toBe(
      m.subtitles_languages({ languages: "nl, en" }),
    );
    expect(languagesLine(unfound.languages)).toBe(m.subtitles_no_languages());
  });

  it("says where each provider stands in the finder's words, whether it is used and what it needs", () => {
    expect(degraded.providers.map(providerLines)).toStrictEqual([
      [
        m.subtitles_provider_refused({ why: "The login was not accepted." }),
        m.subtitles_provider_in_use(),
        m.subtitles_provider_account(),
      ],
      [
        m.subtitles_provider_limited({ when: whenOf(proved) }),
        m.subtitles_provider_in_use(),
      ],
      [m.subtitles_provider_working(), m.subtitles_provider_in_use()],
      [
        m.subtitles_provider_unavailable({ why: "It did not answer." }),
        m.subtitles_provider_unused(),
        m.subtitles_provider_account(),
      ],
      [
        m.subtitles_provider_off(),
        m.subtitles_provider_unused(),
        m.subtitles_provider_account(),
        m.subtitles_provider_paid(),
      ],
    ]);
    expect(providerLine("off")).toBe(m.subtitles_provider_off());
  });

  it("says a provider standing in a word this page has no word for as such", () => {
    expect(providerLine("throttled" as Unlisted)).toBe(m.said_unrecognised());
  });

  it("names a film, a series and one episode of it, and fetches only a whole title alone", () => {
    const items = degraded.missing.map((one) => one.item);
    expect(items.map(itemName)).toStrictEqual([
      m.subtitles_item_film({ id: "12" }),
      m.subtitles_item_series({ id: "7" }),
      m.subtitles_item_episode({ id: "7", season: "2", number: "5" }),
    ]);
    expect(items.map(fetchableAlone)).toStrictEqual([true, true, false]);
    expect(itemName({ which: "movies", id: 3, episode: null })).toBe(
      m.subtitles_item_film({ id: "3" }),
    );
  });

  it("says which wanted languages a title lacks", () => {
    expect(degraded.missing.map(lacksLine)).toStrictEqual([
      m.subtitles_lacks({ languages: "nl" }),
      m.subtitles_lacks({ languages: "nl, en" }),
      m.subtitles_lacks({ languages: "en" }),
    ]);
  });
});

describe("what fetching subtitles or proving the wiring came to", () => {
  it("says each subtitle placed and each language found none in, in the finder's words", () => {
    const film = m.subtitles_item_film({ id: "12" });
    const episode = m.subtitles_item_episode({
      id: "7",
      season: "2",
      number: "5",
    });
    expect(subtitlesLines(fetchedAll)).toStrictEqual([
      m.came_subtitle_placed({
        name: film,
        language: "nl",
        provider: "embeddedsubtitles",
        file: "/films/Example (2020)/Example (2020).nl.srt",
      }),
      m.came_subtitle_unfound({
        name: episode,
        language: "en",
        why: "No provider had it.",
      }),
      m.came_subtitles_nothing({ name: m.subtitles_item_series({ id: "9" }) }),
      m.came_subtitles_unanswered({
        name: m.subtitles_item_series({ id: "8" }),
        why: "The finder could not be reached.",
      }),
      m.subtitles_ready(),
      m.automation_working(),
      m.automation_against({ against: AGAINST }),
      m.automation_checked({ when: whenOf(proved) }),
    ]);
  });

  it("names a title whose fetch came to something this page has no word for, beside the others", () => {
    const wider = {
      ...fetchedAll,
      fetched: [
        { item: { which: "movies", id: 12 }, outcome: { state: "queued" } },
        ...(fetchedAll.fetched ?? []).slice(3),
      ],
    } as unknown as typeof fetchedAll;
    expect(subtitlesLines(wider).slice(0, 2)).toStrictEqual([
      m.named_unrecognised({ name: m.subtitles_item_film({ id: "12" }) }),
      m.came_subtitles_unanswered({
        name: m.subtitles_item_series({ id: "8" }),
        why: "The finder could not be reached.",
      }),
    ]);
  });

  it("says a rehearsal changed nothing, and what it would have fetched", () => {
    expect(subtitlesLines(wouldFetch).slice(0, 2)).toStrictEqual([
      m.came_rehearsed(),
      m.came_subtitles_would({ name: m.subtitles_item_film({ id: "12" }) }),
    ]);
  });

  it("says what a proof came to, unknown as unknown, with why where the stack says", () => {
    expect(subtitlesLines(provedNow)).toStrictEqual([
      m.subtitles_ready(),
      m.automation_working(),
      m.automation_against({ against: AGAINST }),
      m.automation_checked({ when: whenOf(proved) }),
    ]);
    expect(subtitlesLines(untold)).toStrictEqual([
      m.subtitles_complete(),
      m.automation_unknown(),
      m.automation_against({ against: AGAINST }),
      m.automation_never_checked(),
    ]);
    expect(subtitlesLines(unfound)).toStrictEqual([
      m.subtitles_unconfigured(),
      m.automation_unproven(),
      "no subtitle finder watches a curator",
      m.automation_against({ against: AGAINST }),
      m.automation_never_checked(),
    ]);
  });
});
