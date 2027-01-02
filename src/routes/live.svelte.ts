/**
 * One live TV channel a member watches in this browser: opened, played from
 * the transcoded playlist lemonfiber answered at the front door with the pass
 * in it, kept playing on that pass renewed in time, and closed when they leave
 * it.
 *
 * Every judgement is lemonfiber's. Whether the member may watch the channel,
 * where it streams from and whether its pass is renewed is what the `tune`
 * action answered; this holds no session or token of the member's, keeps the
 * address as it came, and keeps of the live stream only the name a renewal and
 * a stop know it by. Where it plays nowhere, or its pass is not renewed, that
 * is said and nothing more plays.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Reaching } from "../api/asking";
import { tuned, type Answer } from "../api/member";
import { whyNothing } from "../lib/untold";
import { browserKeeping, type Keeping } from "../lib/keeping";
import { deviceOf, renewalIn } from "../lib/played";
import type { Asker } from "./hearing.svelte";
import { BROWSER_CLOCK, type Clock, type Screen } from "./screening.svelte";
import * as m from "../paraglide/messages.js";

/** What the `tune` action answers. */
type Tuned = ByKind["tuned"]["data"];

/** The channel being watched, by the id the channels read gave it and its name. */
interface Watched {
  readonly id: string;
  readonly name: string;
}

/** A live stream opened for this browser, by the name a renewal and a stop know it by. */
interface Stream {
  readonly reaching: Reaching;
  readonly name: string;
}

export class Live {
  screen = $state<Screen | undefined>(undefined);

  readonly #asker: () => Asker;
  readonly #turned: (said: string | undefined) => void;
  readonly #keeping: Keeping | undefined;
  readonly #clock: Clock;
  #asked = 0;
  #renewing: (() => void) | undefined;
  #stream: Stream | undefined;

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

  /** Open channel `id`, named `name`, on the device this browser plays on. */
  readonly watch = async (id: string, name: string): Promise<void> => {
    this.#leave();
    const asked = this.#asked;
    this.screen = { at: "asking", id, name };
    const { reaching, member } = this.#asker();
    const answer = await tuned(reaching, {
      id,
      device: deviceOf(this.#keeping, member),
    });
    if (asked !== this.#asked) {
      this.#closeUnwatched(reaching, answer);
      return;
    }
    this.#opened(reaching, { id, name }, answer, asked);
  };

  /** Open again the channel that plays nowhere. */
  readonly retry = async (): Promise<void> => {
    if (this.screen?.at !== "declined") return;
    await this.watch(this.screen.id, this.screen.name);
  };

  /** Say it stopped for good, in words a member reads, and close it. */
  readonly stopped = (said: string): void => {
    const screen = this.screen;
    if (screen === undefined) return;
    this.#leave();
    this.screen = { at: "declined", id: screen.id, name: screen.name, said };
  };

  /** Put the player away, and close the channel. */
  readonly close = (): void => {
    this.#leave();
    this.screen = undefined;
  };

  /** What opening a channel came to: playing, with its pass renewed in time, or declined. */
  #opened(
    reaching: Reaching,
    watched: Watched,
    answer: Answer<Tuned>,
    asked: number,
  ): void {
    if (this.#signedOut(answer)) return;
    if (answer.at !== "answered") {
      this.#declined(watched, answer);
      return;
    }
    const source = answer.value.transcoded ?? undefined;
    const name = answer.value.stream ?? undefined;
    if (source === undefined || name === undefined) {
      if (name !== undefined) this.#stop(reaching, name);
      this.#declined(watched, answer);
      return;
    }
    const stream = { reaching, name };
    this.#stream = stream;
    this.screen = { at: "playing", ...watched, source };
    this.#renewBefore(answer.value, stream, watched, asked);
  }

  /** Ask for the pass to be renewed before it lapses, where lemonfiber said when it does. */
  #renewBefore(
    tuning: Tuned,
    stream: Stream,
    watched: Watched,
    asked: number,
  ): void {
    const lapses = tuning.lapses ?? undefined;
    if (lapses === undefined) return;
    this.#renewing = this.#clock.after(
      renewalIn(lapses, this.#clock.now()),
      () => {
        this.#renewing = undefined;
        void this.#renew(stream, watched, asked);
      },
    );
  }

  /**
   * Renew the pass, and play on where it is renewed; where it is not, say why
   * and play nothing more.
   */
  async #renew(stream: Stream, watched: Watched, asked: number): Promise<void> {
    const answer = await tuned(stream.reaching, { stream: stream.name });
    if (asked !== this.#asked || this.#signedOut(answer)) return;
    if (
      answer.at === "answered" &&
      (answer.value.unlocated ?? undefined) === undefined
    ) {
      this.#renewBefore(answer.value, stream, watched, asked);
      return;
    }
    this.#leave();
    this.#declined(watched, answer);
  }

  /** Where lemonfiber turned the session away: the player is put away, and that is passed on. */
  #signedOut(
    answer: Answer<Tuned>,
  ): answer is Extract<Answer<Tuned>, { at: "refused" }> {
    if (answer.at !== "refused") return false;
    this.#asked += 1;
    this.#renewing?.();
    this.#renewing = undefined;
    this.#stream = undefined;
    this.screen = undefined;
    this.#turned(answer.said);
    return true;
  }

  /** It plays nowhere: said in household words. */
  #declined(
    watched: Watched,
    answer: Exclude<Answer<Tuned>, { at: "refused" }>,
  ): void {
    this.screen = { at: "declined", ...watched, said: declinedOf(answer) };
  }

  /** A channel opened after it was left: closed at once. */
  #closeUnwatched(reaching: Reaching, answer: Answer<Tuned>): void {
    if (this.#signedOut(answer)) return;
    const stream =
      answer.at === "answered" ? (answer.value.stream ?? undefined) : undefined;
    if (stream !== undefined) this.#stop(reaching, stream);
  }

  /** Leave the channel being watched: ask for no more passes, and tell lemonfiber it stopped. */
  #leave(): void {
    this.#asked += 1;
    this.#renewing?.();
    this.#renewing = undefined;
    const stream = this.#stream;
    this.#stream = undefined;
    if (stream !== undefined) this.#stop(stream.reaching, stream.name);
  }

  /** Tell lemonfiber a live stream stopped, passing on a refusal of the session. */
  #stop(reaching: Reaching, stream: string): void {
    void tuned(reaching, { stream, stop: true }).then((answer) => {
      if (answer.at === "refused") this.#turned(answer.said);
    });
  }
}

/**
 * Why a channel plays nowhere, or plays no more, in words a member reads.
 *
 * lemonfiber words what is in the way for the household where it answers a
 * member, and a refusal carrying one of the contract's codes is its own word to
 * them, so each is said as it was said.
 */
function declinedOf(answer: Exclude<Answer<Tuned>, { at: "refused" }>): string {
  if (answer.at === "answered")
    return answer.value.unlocated?.said ?? m.member_live_unlocated();
  return whyNothing(answer, m.member_live_unasked());
}
