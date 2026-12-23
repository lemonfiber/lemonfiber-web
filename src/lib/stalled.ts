/**
 * Which of a member's own acts is not working right now, as lemonfiber said it
 * in the capabilities read answered to their session.
 *
 * An act is playing, asking for something, live TV or signing a device in.
 * lemonfiber names one where a service it needs was stopped again, or left
 * running, after a proof did not hold, and says it in the household's words:
 * what is in the way, and what to do about it. Both sentences are its own and
 * are passed through unchanged. An act the read does not name is working as
 * far as anything here knows, and so is every act while nothing was read.
 */
import type { MemberAct, Obstacle } from "@lemonfiber/sdk-ts/contract";
import type { Able } from "./able";

export type { MemberAct };

/** What stands in the way of the act right now, where the read named it. */
export function stalledOf(
  able: Able | undefined,
  act: MemberAct,
): Obstacle | undefined {
  return able?.stalled?.find((one) => one.act === act)?.obstacle;
}
