/**
 * Letting another device in by the code its own app shows, offered to a
 * member only where lemonfiber said this session may ask it: what the session
 * can use is read once on the way in, and a stack that cannot let a device in
 * by a code, or a read that did not come back or was turned away, offers
 * nothing: every other read on the page answers for the session.
 *
 * Nothing here holds the code past asking with it, and what comes back is said
 * in the household's words alone.
 */
import { ableToApprove, approved, APPROVING } from "../api/approving";
import { offered, type Able } from "../lib/able";
import { approvalSaid } from "../lib/approving";
import type { Asker } from "./hearing.svelte";

export class Approving {
  able = $state<Able | undefined>(undefined);

  readonly offered = $derived(offered(this.able, APPROVING));

  readonly #asker: () => Asker;
  readonly #turned: (said: string | undefined) => void;

  constructor(asker: () => Asker, turned: (said: string | undefined) => void) {
    this.#asker = asker;
    this.#turned = turned;
  }

  /** Read what this session can use, which says whether a device may be let in. */
  async read(): Promise<void> {
    const read = await ableToApprove(this.#asker().reaching);
    if (read.at === "answered") this.able = read.value;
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
