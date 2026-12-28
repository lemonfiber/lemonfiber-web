import { screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { enveloped, replying } from "../api/bodies";
import { kitsChannels } from "../api/channels";
import { markedToMembers } from "../api/obstacles";
import { actedAt, type Able } from "../lib/able";
import { nameOfRoom } from "../lib/rooms";
import type { MemberAct } from "../lib/stalled";
import { kitsReading, ok, signedIn } from "./Member.testing";
import * as m from "../paraglide/messages.js";

/** What Kit's session may use, letting a device in among it, with each act in `acts` not working right now. */
const kitsAble = (acts: readonly MemberAct[]): Able => ({
  scope: "member",
  capabilities: {
    [actedAt("device-approve")]: "available",
    [actedAt("play")]: "available",
  },
  stalled: acts.map((act) => ({ act, obstacle: markedToMembers })),
});

/** Kit's reads answered, the capabilities read answered with each of `reads` in turn and the last from then on. */
function answering(reads: readonly (readonly MemberAct[])[]) {
  let read = 0;
  const { sending } = kitsReading({
    "/api/channels": ok(enveloped("channels", kitsChannels)),
  });
  const answered: typeof sending = (url, init) => {
    if (new URL(url).pathname !== "/api/capabilities") {
      return sending(url, init);
    }
    const acts = reads[Math.min(read, reads.length - 1)] ?? [];
    read += 1;
    return Promise.resolve(
      replying(200, enveloped("capabilities", kitsAble(acts))),
    );
  };
  return answered;
}

const letIn = (): Promise<HTMLElement> =>
  screen.findByRole("region", { name: m.member_device_title() });

const live = (): Promise<HTMLElement> =>
  screen.findByRole("region", { name: m.member_live_title() });

describe("a member told which of their acts is not working right now", () => {
  beforeEach(() => {
    globalThis.history.replaceState(undefined, "", "/held");
  });

  it("is told so wherever the act is offered, in lemonfiber's words and no other", async () => {
    signedIn(answering([["sign-in", "live-tv", "play"]]));

    for (const panel of [await letIn(), await live()]) {
      expect(await within(panel).findByRole("note")).toHaveTextContent(
        `${markedToMembers.said} ${markedToMembers.remedy}`,
      );
    }
    await userEvent.click(
      await screen.findByRole("button", { name: "Arrival" }),
    );
    const card = await screen.findByRole("dialog", { name: "Arrival" });
    expect(await within(card).findByRole("note")).toHaveTextContent(
      markedToMembers.said,
    );
    expect(screen.queryByText(markedToMembers.code)).toBeNull();
  });

  it("is not told it of an act the read does not name", async () => {
    signedIn(answering([["sign-in"]]));

    expect(await within(await letIn()).findByRole("note")).toBeVisible();
    expect(within(await live()).queryByRole("note")).toBeNull();
    await userEvent.click(
      await screen.findByRole("button", { name: "Arrival" }),
    );
    const card = await screen.findByRole("dialog", { name: "Arrival" });
    expect(within(card).queryByRole("note")).toBeNull();
  });

  it("is no longer told it once a read no longer names the act", async () => {
    signedIn(answering([["live-tv"], []]));
    expect(await within(await live()).findByRole("note")).toBeVisible();

    await userEvent.click(
      screen.getByRole("link", { name: new RegExp(nameOfRoom("asked")) }),
    );
    await userEvent.click(
      await screen.findByRole("link", { name: new RegExp(nameOfRoom("held")) }),
    );

    const panel = await live();
    await waitFor(() => {
      expect(within(panel).queryByRole("note")).toBeNull();
    });
  });
});
