/**
 * The metrics dashboard the checks screen draws on a screen of its own: the
 * one the address names, and what it was last drawn from.
 *
 * An answer that lands after the reader has left the dashboard, or moved to
 * another, is put away rather than drawn under the wrong name.
 */
import type { Reaching } from "../api/asking";
import { dashboardAt } from "../lib/places";
import { readDrawn, type Answered, type DrawnRead } from "./readings";

/** The dashboard an address names, and what drew it. */
export class Charting {
  named = $state<string | undefined>(undefined);
  drawn = $state<DrawnRead | undefined>(undefined);

  readonly #reaching: () => Reaching;
  readonly #taken: (answered: Answered<DrawnRead>) => DrawnRead;

  /**
   * Arrived at `path`, asking through `reaching` and handing each answer to
   * `taken`, which stamps it and passes a refusal on.
   */
  constructor(
    path: string,
    reaching: () => Reaching,
    taken: (answered: Answered<DrawnRead>) => DrawnRead,
  ) {
    this.#reaching = reaching;
    this.#taken = taken;
    this.arrive(path);
  }

  /** How many days the store keeps, where the pipeline has said. */
  get keep(): number | undefined {
    const metrics = this.drawn?.metrics;
    return metrics?.ok === true ? metrics.value.keep_days : undefined;
  }

  /** Arrive at `path`, putting away the dashboard drawn before it. */
  arrive(path: string): void {
    this.named = dashboardAt(path);
    this.drawn = undefined;
  }

  /**
   * Draw the dashboard `name` over `range` whole seconds, or over the range
   * lemonfiber draws it over where none is asked for.
   */
  async draw(name: string, range: number | undefined): Promise<void> {
    const read = await readDrawn(this.#reaching(), name, range);
    if (this.named === name) this.drawn = this.#taken(read);
  }

  /** Draw the dashboard `name` again over `seconds`, as a range is picked. */
  readonly redraw = (name: string, seconds: number): void => {
    void this.draw(name, seconds);
  };
}
