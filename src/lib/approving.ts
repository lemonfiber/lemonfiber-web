/**
 * What a member is told letting another device in came to, in the household's
 * words: that it can play now, that it was not let in, lemonfiber's own
 * sentence where it turned the code down, or that it could not be asked.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Answer } from "../api/member";
import { whyNothing } from "./untold";
import * as m from "../paraglide/messages.js";

/** What to tell the member letting a device in came to. */
export function approvalSaid(came: Answer<ByKind["approval"]["data"]>): string {
  if (came.at !== "answered")
    return whyNothing(came, m.member_device_unasked());
  return came.value.approved ? m.member_device_in() : m.member_device_not_in();
}
