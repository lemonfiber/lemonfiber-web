/**
 * A member letting another device of theirs in by the code its own app shows.
 *
 * The code goes to lemonfiber and nowhere else, and nothing here keeps it.
 * lemonfiber names the member from the session and answers only whether the
 * device may play now: never a token, a session or the media server's name.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Reaching } from "./asking";
import { heard, knocked, narrowed, type Answer } from "./member";
import { actedAt } from "../lib/able";

/** What the member's session can use, which says whether a device may be let in. */
const CAPABILITIES = "/api/capabilities";

/** The action a member lets another device in with. */
export const APPROVING = "device-approve";

/** Let in the device showing `code`, on the account of the member the session is for. */
export async function approved(
  reaching: Reaching,
  code: string,
): Promise<Answer<ByKind["approval"]["data"]>> {
  const came = await knocked(reaching, actedAt(APPROVING), {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  return narrowed(came, "approval");
}

/** What the member's session can use, letting another device in among it or not. */
export async function ableToApprove(
  reaching: Reaching,
): Promise<Answer<ByKind["capabilities"]["data"]>> {
  return heard(reaching, CAPABILITIES, "capabilities");
}
