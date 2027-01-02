/**
 * What a member's rooms read beside what they asked for: the kinds they may
 * ask for on Find, where to watch and the live TV channels beside the shelf,
 * with the guide to them once it is opened, and how they are told on the list
 * of what they asked for, this device among them while the house lets a
 * browser be woken, with which of their requests are new.
 *
 * Each is read on the way into the room it is drawn in and dropped on the way
 * out. An answer for a room since left dates nothing and is dropped; being
 * turned away is passed on wherever the member has gone.
 */
import type { Reaching } from "../api/asking";
import { KEY, keyFor, toldHere } from "../api/devicewaking";
import {
  channelsOf,
  chose,
  DOOR,
  guideOf,
  heard,
  kindsOf,
  toldOf,
  type Answer,
  type Heard,
} from "../api/member";
import { whyNothing } from "../lib/untold";
import { standingAt, type Able } from "../lib/able";
import { browserKeeping, type Keeping } from "../lib/keeping";
import { choicesOf, pickedOf, type Kinds } from "../lib/kinds";
import { listedOf, type Channels, type Guide } from "../lib/live";
import type { Whereabouts } from "../lib/rooms";
import {
  keepShown,
  keptShown,
  newlyOf,
  shownOf,
  type Shown,
} from "../lib/seen";
import { toggled, type Telling } from "../lib/telling";
import type { Door } from "../lib/ways";
import type { Household } from "../lib/wire";
import * as m from "../paraglide/messages.js";

/**
 * Being told on this device, where it is offered: not yet asked, being asked,
 * told, or what asking came to where it did not go through.
 */
export type Device =
  | { readonly at: "offered" | "sending" | "told" }
  | { readonly at: "unchosen"; readonly said: string };

/** What choosing how they are told came to, where it did not come to the ways since. */
export type Choosing = "sending" | Exclude<Heard<Telling>, { at: "answered" }>;

/** Who is asking: what reaching lemonfiber takes, and the member the door named. */
export interface Asker {
  readonly reaching: Reaching;
  readonly member: string;
}

export class Hearing {
  kinds = $state<Heard<Kinds> | undefined>(undefined);
  door = $state<Heard<Door> | undefined>(undefined);
  channels = $state<Heard<Channels> | undefined>(undefined);
  guide = $state<Heard<Guide> | "asking" | undefined>(undefined);
  telling = $state<Heard<Telling> | undefined>(undefined);
  choosing = $state<Choosing | undefined>(undefined);
  device = $state<Device | undefined>(undefined);
  fresh = $state<readonly string[]>([]);
  #picked = $state<string | undefined>(undefined);

  readonly choices = $derived(
    this.kinds?.at === "answered" ? choicesOf(this.kinds.value) : undefined,
  );

  readonly listed = $derived(
    listedOf(
      this.channels?.at === "answered" ? this.channels.value : undefined,
    ),
  );

  readonly asking = $derived(
    this.choices === undefined
      ? undefined
      : pickedOf(this.choices, this.#picked),
  );

  readonly #asker: () => Asker;
  readonly #turned: (said: string | undefined) => void;
  readonly #keeping: Keeping | undefined;
  #arrival = 0;
  #guiding = 0;
  #room = "";
  #before: Shown | undefined;
  #key: string | undefined;

  constructor(
    asker: () => Asker,
    turned: (said: string | undefined) => void,
    keeping: Keeping | undefined = browserKeeping(),
  ) {
    this.#asker = asker;
    this.#turned = turned;
    this.#keeping = keeping;
  }

  /**
   * Arrive somewhere: drop what the last room read, and read what this one
   * draws. This device is offered where `able`, what the session can use, says
   * a browser may be woken, and nothing is asked for it otherwise.
   */
  arrive(to: Whereabouts, able: Promise<Able | undefined>): void {
    this.#arrival += 1;
    this.kinds = undefined;
    this.door = undefined;
    this.channels = undefined;
    this.guide = undefined;
    this.telling = undefined;
    this.choosing = undefined;
    this.device = undefined;
    this.#key = undefined;
    this.fresh = [];
    this.#picked = undefined;
    this.#room = "room" in to ? to.room : "";
    const { reaching, member } = this.#asker();
    this.#before = keptShown(this.#keeping, member);
    if (this.#room === "find")
      void this.#take(
        heard(reaching, kindsOf(member), "askable-kinds"),
        (answer) => {
          this.kinds = answer;
        },
      );
    if (this.#room === "held") {
      void this.#take(heard(reaching, DOOR, "front-door"), (answer) => {
        this.door = answer;
      });
      void this.#take(
        heard(reaching, channelsOf(member), "channels"),
        (answer) => {
          this.channels = answer;
        },
      );
    }
    if (this.#room === "asked") {
      void this.#take(
        heard(reaching, toldOf(member), "notify-mine"),
        (answer) => {
          this.telling = answer;
        },
      );
      if (reaching.subscribing !== undefined) void this.#offer(reaching, able);
    }
  }

  /** Offer this device where the session may subscribe a browser. */
  async #offer(
    reaching: Reaching,
    able: Promise<Able | undefined>,
  ): Promise<void> {
    const arrival = this.#arrival;
    if (standingAt(await able, KEY) !== "available") return;
    if (arrival !== this.#arrival) return;
    await this.#take(keyFor(reaching), (answer) => {
      if (answer.at !== "answered") return;
      this.#key = answer.value.public_key;
      this.device = { at: "offered" };
    });
  }

  /** Be told on this device, as its offer asks. */
  readonly onDevice = (): void => {
    void this.tellDevice();
  };

  /** Be told on this device: subscribe this browser and register it as their own. */
  async tellDevice(): Promise<void> {
    const key = this.#key;
    const { subscribing } = this.#asker().reaching;
    if (key === undefined || subscribing === undefined) return;
    if (this.device?.at === "sending") return;
    const arrival = this.#arrival;
    this.device = { at: "sending" };
    const told = await toldHere(this.#asker().reaching, subscribing, key);
    if (arrival !== this.#arrival) return;
    if (told.at === "unsubscribed") {
      this.device = {
        at: "unchosen",
        said:
          told.why === "declined"
            ? m.member_device_declined()
            : m.member_device_unanswered(),
      };
      return;
    }
    if (this.#away(told)) return;
    this.device =
      told.at === "answered"
        ? { at: "told" }
        : { at: "unchosen", said: whyNothing(told, m.member_tell_unchosen()) };
  }

  /** Switch one way of being told the other way, as the list's switch asks. */
  readonly onTick = (id: string): void => {
    void this.tick(id);
  };

  /**
   * Open the guide to the channels they may watch, read as it is opened, where
   * the room lists a channel for them.
   */
  readonly openGuide = (): void => {
    if (this.listed.length === 0) return;
    this.#guiding += 1;
    const guiding = this.#guiding;
    this.guide = "asking";
    const { reaching, member } = this.#asker();
    void this.#take(heard(reaching, guideOf(member), "guide"), (answer) => {
      if (guiding === this.#guiding) this.guide = answer;
    });
  };

  /** Put the guide away, keeping nothing it said. */
  readonly closeGuide = (): void => {
    this.#guiding += 1;
    this.guide = undefined;
  };

  /** Take what was picked to search for and ask in. */
  pick(key: string): void {
    this.#picked = key;
  }

  /**
   * Take what they asked for as it was just answered. On the list of what they
   * asked for, it is shown: what changed since this browser last showed it is
   * marked, and what is shown now is kept in this browser alone.
   */
  saw(household: Household): void {
    if (this.#room !== "asked") return;
    const now = shownOf(household);
    this.fresh = newlyOf(this.#before, now);
    keepShown(this.#keeping, this.#asker().member, now);
  }

  /** Switch one way of being told the other way, and take the ways as they stand since. */
  async tick(id: string): Promise<void> {
    if (this.telling?.at !== "answered" || this.choosing === "sending") return;
    const arrival = this.#arrival;
    this.choosing = "sending";
    const answer = await chose(
      this.#asker().reaching,
      toggled(this.telling.value.offered, id),
    );
    if (this.#away(answer) || arrival !== this.#arrival) return;
    if (answer.at === "answered") {
      this.telling = answer;
      this.choosing = undefined;
      return;
    }
    this.choosing = answer;
  }

  async #take<T>(
    asking: Promise<Answer<T>>,
    take: (answer: Heard<T>) => void,
  ): Promise<void> {
    const arrival = this.#arrival;
    const answer = await asking;
    if (this.#away(answer) || arrival !== this.#arrival) return;
    take(answer);
  }

  /** Whether lemonfiber turned the session away, which is passed on. */
  #away<T>(answer: Answer<T>): answer is Extract<Answer<T>, { at: "refused" }> {
    if (answer.at !== "refused") return false;
    this.#turned(answer.said);
    return true;
  }
}
