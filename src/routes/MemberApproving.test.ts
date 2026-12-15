import { screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { ByKind } from "@lemonfiber/sdk-ts";
import { beforeEach, describe, expect, it } from "vitest";
import { enveloped } from "../api/bodies";
import { actedAt, type Able } from "../lib/able";
import { kitsReading, ok, signedIn, type Replied } from "./Member.testing";
import * as m from "../paraglide/messages.js";
import { SPOKE } from "../api/member";

/** What Kit's session may use, letting a device in among it or not. */
const kitsAble = (approving: Able["capabilities"][string]): Able => ({
  scope: "member",
  capabilities: { [actedAt("device-approve")]: approving },
});

/** What letting a device in came to. */
const letIn: ByKind["approval"]["data"] = { approved: true, rehearsed: false };

/** Kit's reads answered, what the session may use with `able` and a code with `approve`. */
function answering(able: Replied, approve: Replied = ok("")) {
  return kitsReading({
    "/api/capabilities": able,
    "/api/actions/device-approve": approve,
  });
}

const box = (): Promise<HTMLElement> =>
  screen.findByRole("textbox", { name: m.member_device_code() });

describe("a member letting another device in", () => {
  beforeEach(() => {
    globalThis.history.replaceState(undefined, "", "/held");
  });

  it("is offered beside where to watch, and sends the code alone", async () => {
    const { sending, sent } = answering(
      ok(enveloped("capabilities", kitsAble("available"))),
      ok(enveloped("approval", letIn)),
    );
    signedIn(sending);
    await userEvent.type(await box(), "482913");
    await userEvent.click(
      screen.getByRole("button", { name: m.member_device_let_in() }),
    );

    expect(await screen.findByText(m.member_device_in())).toBeVisible();
    const asked = sent.filter(
      (one) => one.method === "POST" && one.url.pathname !== SPOKE,
    );
    expect(asked.map((one) => one.url.pathname)).toEqual([
      "/api/actions/device-approve",
    ]);
    expect(asked[0]?.body).toEqual({ code: "482913" });
  });

  it("says why not in lemonfiber's words where the code let no device in", async () => {
    const { sending } = answering(
      ok(enveloped("capabilities", kitsAble("available"))),
      {
        status: 409,
        body: enveloped("error", {
          code: "PLAY-22",
          summary: "That code didn't let a device in.",
          meaning: "That code didn't let a device in.",
          remedies: [],
          severity: "error",
          state: "actionable",
        }),
      },
    );
    signedIn(sending);
    await userEvent.type(await box(), "482913{Enter}");

    expect(
      await screen.findByText("That code didn't let a device in."),
    ).toBeVisible();
  });

  it("puts the page away where the session no longer stands", async () => {
    const { sending } = answering(
      ok(enveloped("capabilities", kitsAble("available"))),
      { status: 401, body: "The session ended." },
    );
    const { onrefused } = signedIn(sending);
    await userEvent.type(await box(), "482913{Enter}");

    await waitFor(() => {
      expect(onrefused).toHaveBeenCalledWith("The session ended.");
    });
  });

  it.each([
    [
      "the stack cannot let a device in by a code",
      {
        status: 200,
        body: enveloped("capabilities", { scope: "member", capabilities: {} }),
      },
    ],
    [
      "the session may not",
      ok(enveloped("capabilities", kitsAble("unpermitted"))),
    ],
    ["what the session may use could not be read", { status: 500, body: "" }],
  ] as const)("is not offered where %s", async (_where, able: Replied) => {
    const { sending, sent } = answering(able);
    signedIn(sending);
    expect(
      await screen.findByRole("region", { name: m.member_door_title() }),
    ).toBeVisible();
    await waitFor(() => {
      expect(sent.some((one) => one.url.pathname === "/api/capabilities")).toBe(
        true,
      );
    });

    expect(
      screen.queryByRole("textbox", { name: m.member_device_code() }),
    ).not.toBeInTheDocument();
  });
});
