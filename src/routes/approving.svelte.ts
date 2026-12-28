/**
 * Letting another device in by the code its own app shows, offered to a
 * member only where lemonfiber said this session may ask it: what the session
 * can use is read on the way into each room, and a stack that cannot let a
 * device in by a code, or a read that did not come back or was turned away,
 * offers nothing: every other read on the page answers for the session.
 *
 * The same read names which of the member's own acts is not working right now,
 * and each is said where that act is offered for as long as the last read that
 * came back names it.
 *
 * Nothing here holds the code past asking with it, and what comes back is said
 * in the household's words alone.
 */
import { ableToApprove, approved, APPROVING } from "../api/approving";
import { actedAt, drawn, offered, standingAt, type Able } from "../lib/able";
import { approvalSaid } from "../lib/approving";
import { stalledOf, type MemberAct } from "../lib/stalled";
import type { Obstacle } from "../lib/obstacle";
import type { Asker } from "./hearing.svelte";

export class Approving {
  able = $state<Able | undefined>(undefined);

  readonly offered = $derived(offered(this.able, APPROVING));

  /** Whether playing may be offered: not where this stack is not set up for it. */
  readonly plays = $derived(drawn(this.able, "play"));

  /** Whether this stack is not set up for playing in a browser, as it said. */
  readonly unset = $derived(
    standingAt(this.able, actedAt("play")) === "unconfigured",
  );

  readonly #asker: () => Asker;
  readonly #turned: (said: string | undefined) => void;

  constructor(asker: () => Asker, turned: (said: string | undefined) => void) {
    this.#asker = asker;
    this.#turned = turned;
  }

  /** What stands in the way of one of the member's acts right now, where the last read named it. */
  stalled = (act: MemberAct): Obstacle | undefined => stalledOf(this.able, act);

  /**
   * Read what this session can use, which says whether a device may be let in,
   * whether a browser plays here and which of the member's acts is not working
   * right now, and answer with it as the last read that came back said it.
   */
  async read(): Promise<Able | undefined> {
    const read = await ableToApprove(this.#asker().reaching);
    if (read.at === "answered") this.able = read.value;
    return this.able;
  }

  /**
   * Let in the device showing `code`, and say what came of it. Turned away,
   * the session no longer stands.
   */
  approve = async (code: string): Promise<string> => {
    const came = await approved(this.#asker().reaching, code);
    if (came.at === "refused") this.#turned(came.said);
    return approvalSaid(came);
  };
}
