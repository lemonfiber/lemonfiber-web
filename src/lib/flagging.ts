/**
 * What a member is told a flag of a wrong subtitle came to, in the
 * household's words: that another is being looked for, that none was placed
 * in that language, lemonfiber's own sentence where it turned the flag down,
 * or that it could not be passed on.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Answer } from "../api/member";
import { whyNothing } from "./untold";
import * as m from "../paraglide/messages.js";

/** What to tell the member a flag came to. */
export function flagSaid(
  came: Answer<ByKind["subtitle-flag"]["data"]>,
): string {
  if (came.at !== "answered")
    return whyNothing(came, m.member_subtitle_unasked());
  switch (came.value.flagged) {
    case "looking":
      return m.member_subtitle_looking();
    case "none-placed":
      return m.member_subtitle_none();
    default:
      return m.member_subtitle_other();
  }
}
