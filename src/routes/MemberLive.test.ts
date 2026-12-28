import { screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { ByKind, Sending } from "@lemonfiber/sdk-ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { enveloped, replying } from "../api/bodies";
import { kitsChannels, kitsGuide, kitsNews } from "../api/channels";
import { kitsDoor } from "../api/hearings";
import { actedAt } from "../lib/able";
import { nameOfRoom } from "../lib/rooms";
import { kitsNothingPartWay, kitsShelf, yours } from "./mine";
import { signedIn, type Said } from "./Member.testing";
import * as m from "../paraglide/messages.js";

/** One request as the transport was handed it. */
interface Sent {
  readonly url: URL;
  readonly body: Record<string, unknown> | undefined;
}

/** One reply lemonfiber gives. */
type Replied = Exclude<Said, "nothing">;

const ok = (body: string): Replied => ({ status: 200, body });

/**
 * Kit's reads answered, with `channels` listed, the guide answered with `guide`
 * and what the session may use with `able`.
 */
function answering(
  channels: ByKind["channels"]["data"] = kitsChannels,
  guide: Replied = ok(enveloped("guide", kitsGuide)),
  able: Replied = { status: 403, body: "" },
): { sending: Sending; sent: Sent[] } {
  const sent: Sent[] = [];
  const sending: Sending = vi.fn(
    (url: string, init: { method: string; body?: string }) => {
      const one: Sent = {
        url: new URL(url),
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
          case "/api/watching":
            return ok(enveloped("part-way", kitsNothingPartWay));
          case "/api/front-door":
            return ok(enveloped("front-door", kitsDoor));
          case "/api/channels":
            return ok(enveloped("channels", channels));
          case "/api/guide":
            return guide;
          case "/api/capabilities":
            return able;
          case "/api/actions/tune":
            return ok(enveloped("tuned", kitsNews));
          default:
            return { status: 403, body: "" };
        }
      })();
      return Promise.resolve(replying(said.status, said.body));
    },
  );
  return { sending, sent };
}

/** What was asked of the `tune` action, in order. */
const tunings = (sent: Sent[]): (Record<string, unknown> | undefined)[] =>
  sent
    .filter((one) => one.url.pathname === "/api/actions/tune")
    .map((one) => one.body);

describe("a member's live TV", () => {
  beforeEach(() => {
    globalThis.history.replaceState(undefined, "", "/held");
  });

  it("shows each channel the read lists beside the shelf, with what is on now and the guide offered", async () => {
    const { sending, sent } = answering();
    signedIn(sending);

    const list = await screen.findByRole("list", {
      name: m.member_live_title(),
    });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(list).toHaveTextContent(m.member_live_now({ title: "Morning" }));
    expect(
      screen.getByRole("button", { name: m.member_live_guide() }),
    ).toBeInTheDocument();
    const read = sent.find((one) => one.url.pathname === "/api/channels");
    expect(read?.url.searchParams.get("member")).not.toBeNull();
  });

  it("shows no live TV at all where the read lists no channel", async () => {
    const { sending } = answering({ ...kitsChannels, channels: [] });
    signedIn(sending);

    await screen.findByText(m.member_door_title());
    await waitFor(() => {
      expect(sending).toHaveBeenCalledTimes(6);
    });
    expect(screen.queryByText(m.member_live_title())).toBeNull();
    expect(
      screen.queryByRole("button", { name: m.member_live_guide() }),
    ).toBeNull();
  });

  it("opens the guide from the channels, and watches a channel from it", async () => {
    const { sending, sent } = answering();
    signedIn(sending);

    await userEvent.click(
      await screen.findByRole("button", { name: m.member_live_guide() }),
    );
    const guide = await screen.findByRole("dialog", {
      name: m.member_guide_title(),
    });
    expect(await within(guide).findByText("Late")).toBeInTheDocument();
    expect(within(guide).getAllByText(m.member_guide_gap())).not.toHaveLength(
      0,
    );

    await userEvent.click(
      within(guide).getByRole("button", {
        name: m.member_live_watch({ name: "News" }),
      }),
    );
    expect(
      screen.queryByRole("dialog", { name: m.member_guide_title() }),
    ).toBeNull();
    await waitFor(() => {
      expect(tunings(sent)[0]).toMatchObject({ id: "c1" });
    });
    expect(String(tunings(sent)[0]?.["device"])).toMatch(/^[0-9a-f]{32}$/);
  });

  it("offers no channel to watch where no browser plays anything here, in the guide neither", async () => {
    const { sending, sent } = answering(
      undefined,
      undefined,
      ok(
        enveloped("capabilities", {
          scope: "member",
          capabilities: { [actedAt("play")]: "unconfigured" },
        }),
      ),
    );
    signedIn(sending);

    expect(await screen.findByText(m.member_browser_unset())).toBeVisible();
    const list = await screen.findByRole("list", {
      name: m.member_live_title(),
    });
    expect(list).toHaveTextContent(m.member_live_now({ title: "Morning" }));
    await userEvent.click(
      screen.getByRole("button", { name: m.member_live_guide() }),
    );
    await screen.findByRole("dialog", { name: m.member_guide_title() });
    expect(
      screen.queryByRole("button", {
        name: m.member_live_watch({ name: "News" }),
      }),
    ).toBeNull();
    expect(tunings(sent)).toEqual([]);
  });

  it("puts the guide away by its close button", async () => {
    const { sending } = answering();
    signedIn(sending);
    await userEvent.click(
      await screen.findByRole("button", { name: m.member_live_guide() }),
    );
    const guide = await screen.findByRole("dialog", {
      name: m.member_guide_title(),
    });
    await userEvent.click(
      within(guide).getByRole("button", { name: m.member_title_close() }),
    );
    expect(
      screen.queryByRole("dialog", { name: m.member_guide_title() }),
    ).toBeNull();
  });

  it("signs out where the guide is refused the session", async () => {
    const { sending } = answering(kitsChannels, { status: 401, body: "" });
    const { onrefused } = signedIn(sending);
    await userEvent.click(
      await screen.findByRole("button", { name: m.member_live_guide() }),
    );
    await waitFor(() => {
      expect(onrefused).toHaveBeenCalled();
    });
  });

  it("says this browser cannot play the channel, tells lemonfiber it stopped, and opens it again on asking", async () => {
    const { sending, sent } = answering();
    signedIn(sending);
    await userEvent.click(
      await screen.findByRole("button", {
        name: m.member_live_watch({ name: "News" }),
      }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(m.member_play_unplayable());
    await waitFor(() => {
      expect(tunings(sent)[1]).toEqual({
        stream: kitsNews.stream,
        stop: true,
      });
    });

    await userEvent.click(
      within(alert).getByRole("button", { name: m.action_try_again() }),
    );
    await waitFor(() => {
      expect(tunings(sent)[2]).toMatchObject({ id: "c1" });
    });
  });

  it("is put away by its close button", async () => {
    const { sending } = answering();
    signedIn(sending);
    await userEvent.click(
      await screen.findByRole("button", {
        name: m.member_live_watch({ name: "News" }),
      }),
    );
    const alert = await screen.findByRole("alert");
    const player = alert.closest("dialog") as HTMLElement;

    await userEvent.click(
      within(player).getByRole("button", { name: m.member_title_close() }),
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("is put away when the member goes to another room", async () => {
    const { sending } = answering();
    signedIn(sending);
    await userEvent.click(
      await screen.findByRole("button", {
        name: m.member_live_watch({ name: "News" }),
      }),
    );
    await screen.findByRole("alert");

    await userEvent.click(
      screen.getByRole("link", { name: new RegExp(nameOfRoom("asked")) }),
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
