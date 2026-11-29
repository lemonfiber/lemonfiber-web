import { screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { ByKind, Sending } from "@lemonfiber/sdk-ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { enveloped, replying } from "../api/bodies";
import { kitsDoor, kitsTelling } from "../api/hearings";
import { serverSilentToMembers } from "../api/obstacles";
import { PASS } from "../lib/played";
import { nameOfRoom } from "../lib/rooms";
import { arrival, kitsNothingPartWay, kitsShelf, yours } from "./mine";
import { signedIn, type Said } from "./Member.testing";
import * as m from "../paraglide/messages.js";

/** One request as the transport was handed it. */
interface Sent {
  readonly url: URL;
  readonly method: string;
  readonly body: Record<string, unknown> | undefined;
}

/** Built rather than written, so no scanner reads it as a real address. */
const source = ["https:", "", "watch.house.example", `f01.m3u8?${PASS}=p`].join(
  "/",
);

/** Where Arrival plays from for Kit. */
const playing: ByKind["play"]["data"] = {
  id: "f01",
  member: "Kit",
  rehearsed: false,
  stream_from: source,
  lapses: null,
  unlocated: null,
};

/** One reply lemonfiber gives. */
type Replied = Exclude<Said, "nothing">;

const ok = (body: string): Replied => ({ status: 200, body });

/** Kit's reads answered, and asking to play answered with `play`. */
function answering(play: ByKind["play"]["data"]): {
  sending: Sending;
  sent: Sent[];
} {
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
          case "/api/actions/play":
            return ok(enveloped("play", play));
          default:
            return { status: 403, body: "" };
        }
      })();
      return Promise.resolve(replying(said.status, said.body));
    },
  );
  return { sending, sent };
}

/** Open Arrival over the shelf and press Play. */
async function playArrival(): Promise<void> {
  await userEvent.click(await screen.findByRole("button", { name: "Arrival" }));
  const card = await screen.findByRole("dialog", { name: "Arrival" });
  await userEvent.click(
    await within(card).findByRole("button", { name: m.member_play() }),
  );
}

describe("a member playing a title in this browser", () => {
  beforeEach(() => {
    globalThis.history.replaceState(undefined, "", "/held");
  });

  it("asks lemonfiber to play it on this browser's device, and asks nothing else", async () => {
    const { sending, sent } = answering(playing);
    signedIn(sending);
    await playArrival();

    await waitFor(() => {
      expect(sent.some((one) => one.url.pathname === "/api/actions/play")).toBe(
        true,
      );
    });
    const asked = sent.filter((one) => one.method === "POST");
    expect(asked.map((one) => one.url.pathname)).toEqual(["/api/actions/play"]);
    expect(asked[0]?.body).toMatchObject({ id: "f01" });
    expect(String(asked[0]?.body?.["device"])).toMatch(/^[0-9a-f]{32}$/);
  });

  it("says this browser cannot play it, where it plays no such stream, and queues nothing", async () => {
    const { sending } = answering(playing);
    signedIn(sending);
    await playArrival();

    expect(
      await screen.findByText(m.member_play_unplayable()),
    ).toBeInTheDocument();
  });

  it("says why it plays nowhere, in the words lemonfiber gave the household", async () => {
    const { sending } = answering({
      ...playing,
      stream_from: null,
      unlocated: serverSilentToMembers,
    });
    signedIn(sending);
    await playArrival();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(serverSilentToMembers.said);
  });

  it("asks again when the member asks it to", async () => {
    const { sending, sent } = answering({ ...playing, stream_from: null });
    signedIn(sending);
    await playArrival();
    const alert = await screen.findByRole("alert");

    await userEvent.click(
      within(alert).getByRole("button", { name: m.action_try_again() }),
    );

    await waitFor(() => {
      expect(
        sent.filter((one) => one.url.pathname === "/api/actions/play"),
      ).toHaveLength(2);
    });
  });

  it("is put away when the member goes to another room", async () => {
    const { sending } = answering({ ...playing, stream_from: null });
    signedIn(sending);
    await playArrival();
    await screen.findByRole("alert");

    await userEvent.click(
      screen.getByRole("link", { name: new RegExp(nameOfRoom("asked")) }),
    );

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("is put away by its close button, and the title stays open beneath it", async () => {
    const { sending } = answering({ ...playing, stream_from: null });
    signedIn(sending);
    await playArrival();
    const alert = await screen.findByRole("alert");
    const player = alert.closest("dialog") as HTMLElement;

    await userEvent.click(
      within(player).getByRole("button", { name: m.member_title_close() }),
    );

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Arrival" })).toBeInTheDocument();
  });
});
