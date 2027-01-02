/**
 * One title a member plays in this browser: asked for, played from where
 * lemonfiber answered, and kept playing on a pass asked for again in time.
 *
 * Every judgement is lemonfiber's. Whether the member may watch it, and where
 * it streams from, is what the `play` action answered; besides that this only
 * says how far through a title the member is, with the `watched` action, and
 * holds no copy of what a member may watch, ask for or has left to ask for.
 * Where it plays nowhere that is said, and nothing waits to start later.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Reaching } from "../api/asking";
import { played, recorded, type Answer, type PlayingOn } from "../api/member";
import { browserKeeping, type Keeping } from "../lib/keeping";
import { deviceOf, passIn, renewalIn } from "../lib/played";
import { whyNothing } from "../lib/untold";
import type { Progress } from "../lib/progress";
import type { Asker } from "./hearing.svelte";
import * as m from "../paraglide/messages.js";

/** What the `play` action answers. */
type Play = ByKind["play"]["data"];

/** Where playing one title stands. */
export type Screen =
  /** Asked for, and not answered yet. */
  | { readonly at: "asking"; readonly id: string; readonly name: string }
  /** Answered with where it plays from, which is handed to the player as it came. */
  | {
      readonly at: "playing";
      readonly id: string;
      readonly name: string;
      readonly source: string;
    }
  /** It plays nowhere, and why, in words a member reads. */
  | {
      readonly at: "declined";
      readonly id: string;
      readonly name: string;
      readonly said: string;
    };

/** The clock renewals are set by, so a suite can move it. */
export interface Clock {
  readonly now: () => number;
  readonly after: (ms: number, then: () => void) => () => void;
}

/** This browser's own clock. */
export const BROWSER_CLOCK: Clock = {
  now: () => Date.now(),
  after: (ms, then) => {
    const timer = setTimeout(then, ms);
    return () => {
      clearTimeout(timer);
    };
  },
};

export class Screening {
  screen = $state<Screen | undefined>(undefined);

  readonly #asker: () => Asker;
  readonly #turned: (said: string | undefined) => void;
  readonly #keeping: Keeping | undefined;
  readonly #clock: Clock;
  #asked = 0;
  #renewing: (() => void) | undefined;

  constructor(
    asker: () => Asker,
    turned: (said: string | undefined) => void,
    keeping: Keeping | undefined = browserKeeping(),
    clock: Clock = BROWSER_CLOCK,
  ) {
    this.#asker = asker;
    this.#turned = turned;
    this.#keeping = keeping;
    this.#clock = clock;
  }

  /** Ask to play `id`, named `name`, on the device this browser plays on. */
  async play(id: string, name: string): Promise<void> {
    this.#letGo();
    this.#asked += 1;
    const asked = this.#asked;
    this.screen = { at: "asking", id, name };
    const { reaching, member } = this.#asker();
    const answer = await played(reaching, id, {
      device: deviceOf(this.#keeping, member),
    });
    if (asked !== this.#asked) return;
    this.#settle(reaching, id, name, answer, asked);
  }

  /** Ask again to play what plays nowhere. */
  readonly retry = async (): Promise<void> => {
    if (this.screen?.at !== "declined") return;
    await this.play(this.screen.id, this.screen.name);
  };

  /**
   * Say it stopped for good, in words a member reads, ask for no more passes,
   * and draw nothing from one already asked for.
   */
  readonly stopped = (said: string): void => {
    const screen = this.screen;
    if (screen === undefined) return;
    this.#letGo();
    this.#asked += 1;
    this.screen = { at: "declined", id: screen.id, name: screen.name, said };
  };

  /**
   * Say how far through `id` the member is, for the media server to keep as
   * theirs. Nothing on the page waits on it or says whether it was kept;
   * the next place they stop is said in its own right.
   */
  readonly watched = async (id: string, progress: Progress): Promise<void> => {
    const { reaching } = this.#asker();
    await recorded(reaching, id, progress);
  };

  /** Put the player away, and ask for no more passes. */
  readonly close = (): void => {
    this.#letGo();
    this.#asked += 1;
    this.screen = undefined;
  };

  /** What an answer comes to: playing, with the next pass asked for in time, or declined. */
  #settle(
    reaching: Reaching,
    id: string,
    name: string,
    answer: Answer<Play>,
    asked: number,
  ): void {
    if (answer.at === "refused") {
      this.close();
      this.#turned(answer.said);
      return;
    }
    const source =
      answer.at === "answered"
        ? (answer.value.stream_from ?? undefined)
        : undefined;
    const lapses =
      answer.at === "answered" ? (answer.value.lapses ?? undefined) : undefined;
    const pass = source === undefined ? undefined : passIn(source);
    if (source === undefined || pass === undefined) {
      this.screen = { at: "declined", id, name, said: declinedOf(answer) };
      return;
    }
    if (this.screen?.at !== "playing" || this.screen.source !== source) {
      this.screen = { at: "playing", id, name, source };
    }
    if (lapses === undefined) return;
    this.#renewing = this.#clock.after(
      renewalIn(lapses, this.#clock.now()),
      () => {
        this.#renewing = undefined;
        void this.#renew(reaching, id, name, { pass }, asked);
      },
    );
  }

  /** Hand the pass back for a new one around the same session. */
  async #renew(
    reaching: Reaching,
    id: string,
    name: string,
    on: PlayingOn,
    asked: number,
  ): Promise<void> {
    const answer = await played(reaching, id, on);
    if (asked !== this.#asked) return;
    this.#settle(reaching, id, name, answer, asked);
  }

  /** Ask for no more passes for what is playing now. */
  #letGo(): void {
    this.#renewing?.();
    this.#renewing = undefined;
  }
}

/**
 * Why a title plays nowhere, in words a member reads.
 *
 * lemonfiber words what is in the way for the household where it answers a
 * member, and a refusal carrying one of the contract's codes is its own word to
 * them, so each is said as it was said.
 */
function declinedOf(answer: Exclude<Answer<Play>, { at: "refused" }>): string {
  if (answer.at === "answered")
    return answer.value.unlocated?.said ?? m.member_play_unlocated();
  return whyNothing(answer, m.member_play_unasked());
}
