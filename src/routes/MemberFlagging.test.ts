import { screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { ByKind, Sending } from "@lemonfiber/sdk-ts";
import { beforeEach, describe, expect, it } from "vitest";
import { enveloped } from "../api/bodies";
import { arrival } from "./mine";
import {
  kitsReading,
  ok,
  signedIn,
  type Replied,
  type Sent,
} from "./Member.testing";
import * as m from "../paraglide/messages.js";
import { SPOKE } from "../api/member";

/** The household's subtitle languages, by name. */
const spoken: ByKind["subtitle-languages"]["data"] = {
  languages: ["Dutch", "English"],
};

/** What flagging Arrival's English subtitle came to. */
const looking: ByKind["subtitle-flag"]["data"] = {
  id: "f01",
  language: "English",
  flagged: "looking",
  rehearsed: false,
};

/** Kit's reads answered, the languages with `languages` and a flag with `flag`. */
function answering(
  languages: Replied,
  flag: Replied,
): { sending: Sending; sent: Sent[] } {
  return kitsReading({
    "/api/subtitles/languages": languages,
    "/api/actions/subtitle-flag": flag,
  });
}

/** Open Arrival over the shelf. */
async function openArrival(): Promise<HTMLElement> {
  await userEvent.click(await screen.findByRole("button", { name: "Arrival" }));
  const card = await screen.findByRole("dialog", { name: "Arrival" });
  await within(card).findByText(arrival.title?.overview ?? "");
  return card;
}

/** Flag Arrival's subtitle in English. */
async function flagEnglish(card: HTMLElement): Promise<void> {
  await userEvent.click(
    await within(card).findByRole("button", {
      name: m.member_subtitle_wrong(),
    }),
  );
  await userEvent.click(within(card).getByRole("button", { name: "English" }));
}

describe("a member flagging a wrong subtitle", () => {
  beforeEach(() => {
    globalThis.history.replaceState(undefined, "", "/held");
  });

  it("is offered the household's languages by name and flags the one picked", async () => {
    const { sending, sent } = answering(
      ok(enveloped("subtitle-languages", spoken)),
      ok(enveloped("subtitle-flag", looking)),
    );
    signedIn(sending);
    await flagEnglish(await openArrival());

    expect(
      await screen.findByText(m.member_subtitle_looking()),
    ).toBeInTheDocument();
    const asked = sent.filter(
      (one) => one.method === "POST" && one.url.pathname !== SPOKE,
    );
    expect(asked.map((one) => one.url.pathname)).toEqual([
      "/api/actions/subtitle-flag",
    ]);
    expect(asked[0]?.body).toEqual({ id: "f01", language: "English" });
  });

  it("offers nothing to flag where the languages could not be read", async () => {
    const { sending } = answering(
      { status: 500, body: "" },
      ok(enveloped("subtitle-flag", looking)),
    );
    signedIn(sending);
    const card = await openArrival();

    expect(
      within(card).queryByRole("button", { name: m.member_subtitle_wrong() }),
    ).toBeNull();
  });

  it("sends the member back to the door where the flag is turned away", async () => {
    const nobody = "This request carried no token.";
    const { sending } = answering(ok(enveloped("subtitle-languages", spoken)), {
      status: 401,
      body: nobody,
    });
    const { onrefused } = signedIn(sending);
    await flagEnglish(await openArrival());

    await waitFor(() => {
      expect(onrefused).toHaveBeenCalledWith(nobody);
    });
  });
});
