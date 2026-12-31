/**
 * Where finding subtitles stands, and what fetching them or proving the wiring
 * came to.
 *
 * The finder's state, the languages sought in the order they are wanted, each
 * provider with where it stands and whether it is used, each title still
 * missing a wanted language, and whether the wiring is proved. A proof that is
 * unknown is said as unknown, never as working.
 *
 * The words live in `messages/`. What the finder writes into a report, why a
 * provider stands as it does and why a fetch found nothing, is its own and is
 * passed through unchanged.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { proofLines } from "./automations";
import { whenOf } from "./instant";
import { listed } from "./listed";
import { verbatim } from "./terms";
import * as m from "../paraglide/messages.js";

/** The subtitle finder, and what a subtitles request did with it. */
export type Subtitles = ByKind["subtitles"]["data"];

/** One provider the finder offers. */
export type SubtitleProvider = Subtitles["providers"][number];

/** One title still missing a wanted language. */
export type Missing = Subtitles["missing"][number];

/** One title a curator files, as the finder names it. */
export type SubtitledItem = Missing["item"];

/** What a fetch for one title came to. */
type ItemFetched = NonNullable<Subtitles["fetched"]>[number];

/** Where the finder stands, in a sentence. */
export function finderLine(state: Subtitles["state"]): string {
  switch (state) {
    case "unconfigured":
      return m.subtitles_unconfigured();
    case "no-profile":
      return m.subtitles_no_profile();
    case "unproven":
      return m.subtitles_unproven();
    case "ready":
      return m.subtitles_ready();
    case "fetching":
      return m.subtitles_fetching();
    case "complete":
      return m.subtitles_complete();
    case "degraded":
      return m.subtitles_degraded();
    default:
      return m.subtitles_other();
  }
}

/** The languages sought, most wanted first, or that none is. */
export function languagesLine(languages: readonly string[]): string {
  return languages.length === 0
    ? m.subtitles_no_languages()
    : m.subtitles_languages({ languages: listed(languages) });
}

/** Where one provider stands, in a sentence. */
export function providerLine(state: SubtitleProvider["state"]): string {
  if (state === "working") return m.subtitles_provider_working();
  if (state === "off") return m.subtitles_provider_off();
  if (typeof state === "string") return m.said_unrecognised();
  if ("rate-limited" in state) {
    return m.subtitles_provider_limited({
      when: whenOf(state["rate-limited"].until),
    });
  }
  if ("unavailable" in state) {
    return m.subtitles_provider_unavailable({ why: state.unavailable.why });
  }
  return "refused" in state
    ? m.subtitles_provider_refused({ why: state.refused.why })
    : m.said_unrecognised();
}

/** One provider: where it stands, whether it is used, and what it needs. */
export function providerLines(provider: SubtitleProvider): readonly string[] {
  return [
    providerLine(provider.state),
    provider.in_use
      ? m.subtitles_provider_in_use()
      : m.subtitles_provider_unused(),
    ...(provider.account ? [m.subtitles_provider_account()] : []),
    ...(provider.paid ? [m.subtitles_provider_paid()] : []),
  ];
}

/** A title the finder names, in words: its kind, its id and any episode. */
export function itemName(item: SubtitledItem): string {
  const id = String(item.id);
  const episode = item.episode ?? undefined;
  if (episode !== undefined) {
    return m.subtitles_item_episode({
      id,
      season: String(episode.season),
      number: String(episode.number),
    });
  }
  switch (item.which) {
    case "tv":
      return m.subtitles_item_series({ id });
    case "movies":
      return m.subtitles_item_film({ id });
    default:
      return m.subtitles_item_other({ id });
  }
}

/** Whether one title can be fetched alone: a whole title, not one episode. */
export function fetchableAlone(item: SubtitledItem): boolean {
  return (item.episode ?? undefined) === undefined;
}

/** The wanted languages one title lacks, in a sentence. */
export function lacksLine(missing: Missing): string {
  return m.subtitles_lacks({ languages: listed(missing.languages) });
}

/** What a fetch for one title came to, a sentence at a time. */
function fetchedLines(fetched: ItemFetched): readonly string[] {
  const name = itemName(fetched.item);
  const { outcome } = fetched;
  switch (outcome.state) {
    case "fetched":
      return [
        ...outcome.placed.map((one) =>
          m.came_subtitle_placed({
            name,
            language: one.language,
            provider: one.provider,
            file: verbatim(one.file),
          }),
        ),
        ...outcome.unfound.map((one) =>
          m.came_subtitle_unfound({
            name,
            language: one.language,
            why: one.why,
          }),
        ),
        ...(outcome.placed.length === 0 && outcome.unfound.length === 0
          ? [m.came_subtitles_nothing({ name })]
          : []),
      ];
    case "rehearsed":
      return [m.came_subtitles_would({ name })];
    case "unanswered":
      return [m.came_subtitles_unanswered({ name, why: outcome.why })];
    default:
      return [m.named_unrecognised({ name })];
  }
}

/** What fetching subtitles or proving the wiring came to, line by line. */
export function subtitlesLines(report: Subtitles): readonly string[] {
  const fetched = report.fetched ?? [];
  return [
    ...(report.rehearsed ? [m.came_rehearsed()] : []),
    ...fetched.flatMap(fetchedLines),
    finderLine(report.state),
    ...proofLines(report.proof),
  ];
}
