/**
 * What a member is told a flag of a wrong subtitle came to, in the
 * household's words: that another is being looked for, that none was placed
 * in that language, lemonfiber's own sentence where it turned the flag down,
 * or that it could not be passed on.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import { saidNo, type Answer } from "../api/member";
import * as m from "../paraglide/messages.js";

/** What to tell the member a flag came to. */
export function flagSaid(
  came: Answer<ByKind["subtitle-flag"]["data"]>,
): string {
  if (came.at !== "answered")
    return saidNo(came) ?? m.member_subtitle_unasked();
  return came.value.flagged === "looking"
    ? m.member_subtitle_looking()
    : m.member_subtitle_none();
}
