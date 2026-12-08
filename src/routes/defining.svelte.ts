/**
 * Asking lemonfiber what one word means, typed as the operator met it.
 *
 * The glossary the console reads whole explains a term where it stands. A word
 * typed here is asked of lemonfiber alone, which matches it without regard to
 * case and on every other form it writes the word in, and says in its own
 * words what it explains where it does not explain this one. What it answered
 * is kept until the next word.
 */
import type { Reading } from "@lemonfiber/sdk-ts";
import { asked, turnedAway, type Handing } from "../api/asking";
import type { Word } from "../lib/wire";

/** What the glossary panel is handed to ask about one word with. */
export interface Definer {
  /** What the word asked about last means, or why it could not be said. */
  readonly reading: Reading<Word> | undefined;
  /** Whether a word is being asked about, which silences the control. */
  readonly busy: boolean;
  /** What asking about one word asks for. */
  readonly onlook: (word: string) => void;
}

/** What the word asked about last means, and whether one is being asked about. */
export class Defining {
  /** What the word asked about last means, or why it could not be said. */
  reading = $state<Reading<Word> | undefined>(undefined);

  /** Whether a word is being asked about. */
  busy = $state(false);

  readonly #asking: Handing;

  constructor(asking: Handing) {
    this.#asking = asking;
  }

  /** Ask what one word means. */
  async look(word: string): Promise<void> {
    this.busy = true;
    const answer = await asked(this.#asking.reaching(), "explain", "word", {
      word,
    });
    this.busy = false;
    if (turnedAway(answer)) this.#asking.onrefused();
    this.reading = answer;
  }

  /** What the glossary panel is handed. */
  get definer(): Definer {
    return {
      reading: this.reading,
      busy: this.busy,
      onlook: (word: string) => {
        void this.look(word);
      },
    };
  }
}
