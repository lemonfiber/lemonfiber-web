/**
 * What is new on the stack, as the console holds it: what this browser saw of
 * each kind, the items the overview lists, and the marks the menu carries.
 *
 * The marks come off the stream, which names the newest of each kind whenever
 * one changes, so no screen but the overview asks for the items. What was seen
 * is kept in this browser alone and is never sent anywhere.
 */
import type { Reading } from "@lemonfiber/sdk-ts";
import { asked, turnedAway, type Handing } from "../api/asking";
import { browserKeeping, type Keeping } from "../lib/keeping";
import {
  headsOfNews,
  headsOfNewest,
  keepNoticed,
  keptNoticed,
  metWith,
  NEWS_KINDS,
  seenWith,
  talliesOf,
  type Heads,
  type News,
  type Newest,
  type Noticed,
} from "../lib/news";
import type { Place } from "../lib/places";

/** What the overview's panel is handed. */
export interface Shown {
  /** Every item the stack lists as new, or why it could not be read. */
  readonly told: Reading<News>;
  /** What this browser saw of each kind when it last looked. */
  readonly noticed: Noticed;
  /** Take everything one answer listed as seen. */
  readonly onseen: (news: News) => void;
}

/** What is new on the stack, as the console holds it. */
export class Newsroom {
  /** Every item the stack lists as new, where the overview has asked. */
  told = $state<Reading<News> | undefined>(undefined);

  /** What this browser saw of each kind when it last looked. */
  noticed = $state<Noticed>({});

  readonly #handing: Handing;
  readonly #keeping: Keeping | undefined;

  constructor(
    handing: Handing,
    keeping: Keeping | undefined = browserKeeping(),
  ) {
    this.#handing = handing;
    this.#keeping = keeping;
    this.noticed = keptNoticed(keeping);
  }

  /** Ask for every item, for the screen that lists them. */
  async read(): Promise<void> {
    const answer = await asked(this.#handing.reaching(), "news", "news-items");
    if (turnedAway(answer)) this.#handing.onrefused();
    this.told = answer;
    if (answer.ok) this.#meet(headsOfNews(answer.value));
  }

  /** Take what the stream named, where a kind was never seen before. */
  heard(newest: Newest): void {
    this.#meet(headsOfNewest(newest));
  }

  /** Take everything one answer listed as seen. */
  readonly seen = (news: News): void => {
    this.#keep(seenWith(this.noticed, headsOfNews(news)));
  };

  /** What the overview is handed, once the news read has answered. */
  get shown(): Shown | undefined {
    return this.told === undefined
      ? undefined
      : { told: this.told, noticed: this.noticed, onseen: this.seen };
  }

  /** What the menu says beside each place, from what the stream last named. */
  talliesOf(newest: Newest | undefined): Partial<Record<Place, string>> {
    return newest === undefined
      ? {}
      : talliesOf(this.noticed, headsOfNewest(newest));
  }

  /** Take a kind never seen before as seen, and keep it. */
  #meet(heads: Heads): void {
    const unmet = NEWS_KINDS.some(
      (kind) => this.noticed[kind] === undefined && heads[kind] !== undefined,
    );
    if (unmet) this.#keep(metWith(this.noticed, heads));
  }

  /** Hold what was seen, and keep it in this browser. */
  #keep(noticed: Noticed): void {
    this.noticed = noticed;
    keepNoticed(this.#keeping, noticed);
  }
}
