/**
 * Waking this browser: subscribing the surface's worker with the stack's
 * public key and registering it under a name, then reading the phones that
 * can be woken again so it is listed with them.
 *
 * Offered where the browser has a push manager to hand. Being turned away is
 * passed on as every other refusal of the key.
 */
import { turnedAway, type Handing } from "../api/asking";
import { wakingOf } from "../api/waking";
import { refusedBy, type Told } from "../lib/refused";
import { said } from "../lib/said";
import * as m from "../paraglide/messages.js";

/** What the browser giving nothing comes to, as the panel says it. */
const failing = {
  declined: m.waking_declined,
  unanswered: m.waking_unanswered,
} as const;

/** What the browser waking panel is handed to wake this browser with. */
export interface Waker {
  /** Whether this browser has a push manager to subscribe. */
  readonly wakeable: boolean;
  /** What waking this browser last came to, as a sentence. */
  readonly said: Told | undefined;
  /** Whether a registration is under way, which silences the controls. */
  readonly busy: boolean;
  /** Subscribe this browser and register it under `name`. */
  readonly onwake: (name: string) => void;
}

/** This browser's registration as a push endpoint, and what it came to. */
export class Waking {
  said = $state<Told | undefined>(undefined);
  busy = $state(false);

  readonly #handing: Handing;
  readonly #reread: () => Promise<void>;

  /** Woken through `handing`, reading the phones that can be woken with `reread`. */
  constructor(handing: Handing, reread: () => Promise<void>) {
    this.#handing = handing;
    this.#reread = reread;
  }

  /** Subscribe this browser and register it under `name`, then read the phones that can be woken again. */
  async wake(name: string): Promise<void> {
    const reaching = this.#handing.reaching();
    const { subscribing } = reaching;
    if (subscribing === undefined) return;
    this.busy = true;
    const answer = await wakingOf(reaching, subscribing, name);
    this.busy = false;
    if ("subscriber" in answer) {
      this.said = failing[answer.subscriber]();
      return;
    }
    if (!answer.ok) {
      if (turnedAway(answer)) this.#handing.onrefused();
      this.said = refusedBy(answer.problem);
      return;
    }
    const { note } = answer.value;
    const registered = m.waking_registered({ name: answer.value.name });
    this.said = said(note) ? `${registered} ${note}` : registered;
    await this.#reread();
  }

  /** Everything the panel is given to act with. */
  get waker(): Waker {
    return {
      wakeable: this.#handing.reaching().subscribing !== undefined,
      said: this.said,
      busy: this.busy,
      onwake: (name) => {
        void this.wake(name);
      },
    };
  }
}
