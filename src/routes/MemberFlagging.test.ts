import { screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { ByKind, Sending } from "@lemonfiber/sdk-ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { enveloped, replying } from "../api/bodies";
import { kitsDoor, kitsTelling } from "../api/hearings";
import { arrival, kitsNothingPartWay, kitsShelf, yours } from "./mine";
import { signedIn, type Said } from "./Member.testing";
import * as m from "../paraglide/messages.js";

/** One request as the transport was handed it. */
interface Sent {
  readonly url: URL;
  readonly method: string;
  readonly body: Record<string, unknown> | undefined;
}

/** One reply lemonfiber gives. */
type Replied = Exclude<Said, "nothing">;

const ok = (body: string): Replied => ({ status: 200, body });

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
  const sent: Sent[] = [];
  const sending: Sending = vi.fn(
    (url: string, init: { method: string; body?: string }) => {
      const one: Sent = {
        url: new URL(url),
        method: init.method,
        body:
          init.body === undefined
            ? undefined
            : (JSON.parse(init.body) as Record<string, unknown>),
      };
      sent.push(one);
      const said = ((): Replied => {
        switch (one.url.pathname) {
          case "/api/requests":
            return ok(enveloped("household", yours));
          case "/api/held":
            return ok(enveloped("held", kitsShelf));
          case "/api/held/f01":
            return ok(enveloped("title", arrival));
          case "/api/watching":
            return ok(enveloped("part-way", kitsNothingPartWay));
          case "/api/front-door":
            return ok(enveloped("front-door", kitsDoor));
          case "/api/notify/mine":
            return ok(enveloped("notify-mine", kitsTelling));
          case "/api/subtitles/languages":
            return languages;
          case "/api/actions/subtitle-flag":
            return flag;
          default:
            return { status: 403, body: "" };
        }
      })();
      return Promise.resolve(replying(said.status, said.body));
    },
  );
  return { sending, sent };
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
    const asked = sent.filter((one) => one.method === "POST");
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
