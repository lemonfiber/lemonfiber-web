/**
 * Fetching subtitles now and proving the wiring, and how the asking reads.
 *
 * Two requests, each named as the command line names it and each sent as
 * soon as it is pressed: neither changes what the household chose, and what
 * comes back is the outcome to read. A fetch is for every title missing a
 * wanted language, or for one whole title named by its kind and the curator's
 * id for it; one episode is fetched with the rest of its series, since the
 * request names no episode.
 */
import type { Arguments } from "../api/acting";
import { sameDoing, type Asker, type Family } from "./asker";
import type { Came } from "./came";
import type { SubtitledItem } from "./subtitled";
import type { Requested, Subtitling } from "./work";

/** Every request the subtitles panel makes. */
export const everySubtitling: readonly Subtitling[] = [
  "subtitles-fetch",
  "subtitles-prove",
];

/** Whether a record is of something the subtitles panel asked for. */
export function isSubtitling(doing: Requested): doing is Subtitling {
  const subtitling: readonly Requested[] = everySubtitling;
  return subtitling.includes(doing);
}

/** One asking. */
export type Subtitle =
  /** A fetch for every title missing a wanted language. */
  | { readonly doing: "subtitles-fetch" }
  /** A fetch for one whole title. */
  | {
      readonly doing: "subtitles-fetch";
      readonly item: Pick<SubtitledItem, "which" | "id">;
    }
  /** The wiring proof run. */
  | { readonly doing: "subtitles-prove" };

/** What to send for one asking. */
export function givenForSubtitle(subtitle: Subtitle): Arguments {
  return "item" in subtitle
    ? { media_type: subtitle.item.which, item_id: subtitle.item.id }
    : {};
}

/** How the subtitles panel's requests are asked for. */
export const subtitling: Family<Subtitle> = {
  owns: isSubtitling,
  question: () => undefined,
  given: givenForSubtitle,
  same: sameDoing,
};

/**
 * Whether what a piece of work came to changed where finding subtitles
 * stands, which is what the subtitles panel draws. A rehearsal changed nothing.
 */
export function changedTheSubtitles(came: Came): boolean {
  return came.kind === "subtitles" && !came.report.rehearsed;
}

/**
 * Everything the subtitles panel is given to act with, and what pressing its
 * controls asks for.
 */
export type Subtitler = Asker<Subtitle>;
