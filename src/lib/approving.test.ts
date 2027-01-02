import { unreachable } from "@lemonfiber/sdk-ts";
import { describe, expect, it } from "vitest";
import { approvalSaid } from "./approving";
import * as m from "../paraglide/messages.js";
import { askingToTell } from "./untold";

const answered = (approved: boolean, rehearsed = false) =>
  ({ at: "answered", value: { approved, rehearsed } }) as const;

describe("what letting another device in came to", () => {
  it("says the device can play now, or that it was not let in", () => {
    expect(approvalSaid(answered(true))).toBe(m.member_device_in());
    expect(approvalSaid(answered(false, true))).toBe(m.member_device_not_in());
  });

  it("keeps lemonfiber's sentence where it turned the code down", () => {
    expect(
      approvalSaid({
        at: "unanswered",
        problem: {
          kind: "refused",
          message: "That code didn't let a device in.",
          code: "PLAY-22",
        },
      }),
    ).toBe("That code didn't let a device in.");
  });

  it("says it could not be asked where nothing came back to say", () => {
    expect(approvalSaid({ at: "unanswered", problem: unreachable() })).toBe(
      askingToTell(m.member_device_unasked()),
    );
    expect(approvalSaid({ at: "refused", said: undefined })).toBe(
      askingToTell(m.member_device_unasked()),
    );
  });
});
