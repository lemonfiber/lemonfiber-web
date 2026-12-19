/**
 * The forms chosen on the overview, and what starting them would come to.
 *
 * Asked whenever what is chosen changes, so the answer is on the screen before
 * the control that starts them is pressed. Every chosen form is named to the
 * read, which answers for all of them together: a program two of them share
 * starts once and is counted once. An answer that arrives after the choice
 * moved on is about a choice nobody is looking at, and is dropped.
 */
import type { Reading } from "@lemonfiber/sdk-ts";
import { asked, turnedAway, type Handing } from "../api/asking";
import type { Preview } from "../lib/wire";

/** The forms chosen, and the rehearsal of starting them. */
export class Rehearsing {
  chosen = $state<readonly string[]>([]);
  preview = $state<Reading<Preview> | undefined>(undefined);
  previewedAt = $state<number | undefined>(undefined);

  readonly #handing: Handing;

  /** Rehearsed through `handing`. */
  constructor(handing: Handing) {
    this.#handing = handing;
  }

  /** Choose `form`, or unchoose it where it was chosen, and rehearse the choice. */
  choose(form: string): void {
    this.chosen = this.chosen.includes(form)
      ? this.chosen.filter((one) => one !== form)
      : [...this.chosen, form];
    void this.#rehearse();
  }

  /** Ask what starting the forms chosen now would come to. */
  async #rehearse(): Promise<void> {
    this.preview = undefined;
    this.previewedAt = undefined;
    if (this.chosen.length === 0) return;

    const asking = [...this.chosen];
    const answer = await asked(this.#handing.reaching(), "forms", "preview", {
      form: asking,
    });
    if (this.chosen.join("\n") !== asking.join("\n")) return;
    this.preview = answer;
    this.previewedAt = Date.now();
    if (turnedAway(answer)) this.#handing.onrefused();
  }
}
