/**
 * A member's page saying it is in use, which is what renews their grant to
 * play.
 *
 * lemonfiber names the member from the session and renews that member's grant
 * alone. Nothing waits on the answer: a page that could not say so goes on, and
 * says so again the next time it is shown.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Reaching } from "./asking";
import { knocked, narrowed, type Answer } from "./member";
import { actedAt } from "../lib/able";
import { speaking } from "../lib/speaking";

/** The action a member's page says it is in use with. */
export const SPEAKING = "spoke";

/** Say the member this session is for is using their page, answered until when their grant holds. */
export async function spoken(
  reaching: Reaching,
): Promise<Answer<ByKind["renewed"]["data"]>> {
  const came = await knocked(reaching, actedAt(SPEAKING), {
    method: "POST",
    body: JSON.stringify({}),
  });
  return narrowed(came, "renewed");
}

/**
 * Say the member's page is in use as it opens, each time it is shown again and
 * a day after it last said so while it stays open. Answers what stops it.
 */
export function inUse(reaching: Reaching): () => void {
  return speaking(() => {
    void spoken(reaching);
  });
}
