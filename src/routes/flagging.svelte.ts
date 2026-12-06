/**
 * A wrong subtitle a member flags on a title opened over their shelf: the
 * household's subtitle languages, read by name each time a title is opened,
 * and what flagging one came to, in the household's words.
 *
 * Nothing here holds a language code or a setting. The names are lemonfiber's
 * answer, and where it did not answer none is offered.
 */
import { flagged, heard, SUBTITLE_LANGUAGES } from "../api/member";
import { flagSaid } from "../lib/flagging";
import type { Asker } from "./hearing.svelte";

export class Flagging {
  languages = $state<readonly string[]>([]);

  readonly #asker: () => Asker;
  readonly #turned: (said: string | undefined) => void;
  #asked = 0;

  constructor(asker: () => Asker, turned: (said: string | undefined) => void) {
    this.#asker = asker;
    this.#turned = turned;
  }

  /** Read the household's languages for a title just opened, dropping any earlier read. */
  async open(): Promise<void> {
    this.close();
    const latest = this.#asked;
    const spoken = await heard(
      this.#asker().reaching,
      SUBTITLE_LANGUAGES,
      "subtitle-languages",
    );
    if (latest === this.#asked && spoken.at === "answered")
      this.languages = spoken.value.languages;
  }

  /** Offer no language, and drop a read still on its way. */
  close(): void {
    this.#asked += 1;
    this.languages = [];
  }

  /**
   * Flag the subtitle placed for `id` in `language` as wrong, and say what
   * came of it. Turned away, the session no longer stands.
   */
  flag = async (id: string, language: string): Promise<string> => {
    const came = await flagged(this.#asker().reaching, id, language);
    if (came.at === "refused") this.#turned(came.said);
    return flagSaid(came);
  };
}
