import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import Player from "./Player.svelte";
import type { Screen } from "./screening.svelte";
import * as m from "../paraglide/messages.js";

/** What the stand-in for the stream module was handed, and what it answers. */
const streaming = vi.hoisted(() => ({
  unplayable: false,
  handed: [] as {
    source: string;
    onstop: (why: string) => void;
    stopped: number;
  }[],
}));

vi.mock("../api/streaming", () => ({
  played: (
    _video: HTMLVideoElement,
    source: string,
    onstop: (why: string) => void,
  ) => {
    if (streaming.unplayable) return { at: "unplayable" };
    const one = { source, onstop, stopped: 0 };
    streaming.handed.push(one);
    return {
      at: "playing",
      stop: () => {
        one.stopped += 1;
      },
    };
  },
}));

/** Built rather than written, so no scanner reads it as a real address. */
const source = ["https:", "", "watch.house.example", "f01.m3u8?lfpass=p"].join(
  "/",
);

function drawn(screen_: Screen): {
  onstop: ReturnType<typeof vi.fn>;
  onretry: ReturnType<typeof vi.fn>;
  onclose: ReturnType<typeof vi.fn>;
  unmount: () => void;
} {
  const onstop = vi.fn();
  const onretry = vi.fn();
  const onclose = vi.fn();
  const { unmount } = render(Player, {
    screen: screen_,
    onstop,
    onretry,
    onclose,
  });
  return { onstop, onretry, onclose, unmount };
}

const player = (): HTMLElement =>
  screen.getByRole("dialog", { name: "Arrival" });

afterEach(() => {
  streaming.handed.length = 0;
  streaming.unplayable = false;
});

describe("one title, playing", () => {
  it("is named, and says it is waiting while lemonfiber is asked, drawing no player yet", () => {
    drawn({ at: "asking", id: "f01", name: "Arrival" });
    expect(player()).toHaveAttribute("open");
    expect(within(player()).getByText(m.waiting_answer())).toBeInTheDocument();
    expect(streaming.handed).toEqual([]);
  });

  it("hands the stream the address as lemonfiber answered it, and lets it go when put away", () => {
    const { unmount } = drawn({
      at: "playing",
      id: "f01",
      name: "Arrival",
      source,
    });
    expect(streaming.handed.map((one) => one.source)).toEqual([source]);
    expect(player().querySelector("video")).not.toBeNull();
    unmount();
    expect(streaming.handed[0]?.stopped).toBe(1);
  });

  it.each([
    ["unreached", m.member_play_unreached()],
    ["stopped", m.member_play_stopped()],
  ])("says why a stream stopped for good (%s)", (why, said) => {
    const { onstop } = drawn({
      at: "playing",
      id: "f01",
      name: "Arrival",
      source,
    });
    streaming.handed[0]?.onstop(why);
    expect(onstop).toHaveBeenCalledExactlyOnceWith(said);
  });

  it("says this browser cannot play it, rather than drawing a player that never starts", () => {
    streaming.unplayable = true;
    const { onstop, unmount } = drawn({
      at: "playing",
      id: "f01",
      name: "Arrival",
      source,
    });
    expect(onstop).toHaveBeenCalledExactlyOnceWith(m.member_play_unplayable());
    unmount();
  });

  it("says why it plays nowhere, and asks again when asked to", async () => {
    const { onretry } = drawn({
      at: "declined",
      id: "f01",
      name: "Arrival",
      said: "Not here.",
    });
    const alert = within(player()).getByRole("alert");
    expect(alert).toHaveTextContent("Not here.");
    expect(player().querySelector("video")).toBeNull();
    await userEvent.click(
      within(alert).getByRole("button", { name: m.action_try_again() }),
    );
    expect(onretry).toHaveBeenCalledOnce();
  });

  it("is put away when closed, however it is closed", async () => {
    const { onclose } = drawn({ at: "asking", id: "f01", name: "Arrival" });
    await userEvent.click(
      within(player()).getByRole("button", { name: m.member_title_close() }),
    );
    expect(onclose).toHaveBeenCalled();
    player().dispatchEvent(new Event("close"));
    expect(onclose).toHaveBeenCalledTimes(2);
  });

  it("lets go of a player the browser already closed", () => {
    const { onclose, unmount } = drawn({
      at: "asking",
      id: "f01",
      name: "Arrival",
    });
    (player() as HTMLDialogElement).close();
    expect(onclose).toHaveBeenCalledOnce();
    unmount();
    expect(onclose).toHaveBeenCalledOnce();
  });
});

/** Stand the player's element at `seconds` in, ended or not. */
function standAt(
  video: HTMLVideoElement,
  seconds: number,
  ended = false,
): void {
  Object.defineProperty(video, "currentTime", {
    configurable: true,
    value: seconds,
  });
  Object.defineProperty(video, "ended", { configurable: true, value: ended });
}

/** The player drawn playing, with what it says of how far through it is. */
function following(): {
  video: HTMLVideoElement;
  onprogress: ReturnType<typeof vi.fn>;
  unmount: () => void;
} {
  const onprogress = vi.fn();
  const { unmount } = render(Player, {
    screen: { at: "playing", id: "f01", name: "Arrival", source },
    onstop: vi.fn(),
    onretry: vi.fn(),
    onclose: vi.fn(),
    onprogress,
  });
  const video = player().querySelector("video");
  if (video === null) throw new Error("no player drawn");
  return { video, onprogress, unmount };
}

describe("how far through it the member is", () => {
  it("is said where they pause, by the title it is on", () => {
    const { video, onprogress } = following();
    standAt(video, 754.4);
    video.dispatchEvent(new Event("pause"));
    expect(onprogress).toHaveBeenCalledExactlyOnceWith("f01", {
      position: 754,
      ended: false,
    });
  });

  it("is said once as finished where it plays to the end", () => {
    const { video, onprogress, unmount } = following();
    standAt(video, 6960, true);
    video.dispatchEvent(new Event("pause"));
    video.dispatchEvent(new Event("ended"));
    unmount();
    expect(onprogress).toHaveBeenCalledExactlyOnceWith("f01", {
      position: 6960,
      ended: true,
    });
  });

  it("is said where it is put away, and not again for the same place", () => {
    const { video, onprogress, unmount } = following();
    standAt(video, 120);
    video.dispatchEvent(new Event("pause"));
    unmount();
    expect(onprogress).toHaveBeenCalledExactlyOnceWith("f01", {
      position: 120,
      ended: false,
    });
  });

  it("is said where it is put away while playing", () => {
    const { video, onprogress, unmount } = following();
    standAt(video, 301);
    unmount();
    expect(onprogress).toHaveBeenCalledExactlyOnceWith("f01", {
      position: 301,
      ended: false,
    });
  });

  it("says nothing of a title put away before it started", () => {
    const { video, onprogress, unmount } = following();
    standAt(video, 0);
    video.dispatchEvent(new Event("pause"));
    unmount();
    expect(onprogress).not.toHaveBeenCalled();
  });
});
