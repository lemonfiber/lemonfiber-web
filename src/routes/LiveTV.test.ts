import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import LiveTV from "./LiveTV.svelte";
import { kitsChannels, kitsGuide, ON_AIR } from "../api/channels";
import * as m from "../paraglide/messages.js";

/** Live TV drawn with nothing open, every callback a spy. */
function drawn(
  over: Partial<Parameters<typeof render<typeof LiveTV>>[1]> = {},
) {
  const props = {
    listed: kitsChannels.channels,
    guide: undefined,
    screen: undefined,
    now: ON_AIR,
    onwatch: vi.fn(),
    onguide: vi.fn(),
    onunguide: vi.fn(),
    onstop: vi.fn(),
    onretry: vi.fn(),
    onclose: vi.fn(),
    ...over,
  };
  render(LiveTV, props);
  return props;
}

describe("live TV beside the shelf", () => {
  it("draws nothing where no channel is listed: no list, no guide, no way to either", () => {
    drawn({ listed: [], guide: { at: "answered", value: kitsGuide } });
    expect(screen.queryByText(m.member_live_title())).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("puts the guide away before watching a channel from it", async () => {
    const props = drawn({ guide: { at: "answered", value: kitsGuide } });
    const guide = screen.getByRole("dialog", { name: m.member_guide_title() });
    await userEvent.click(
      within(guide).getByRole("button", {
        name: m.member_live_watch({ name: "News" }),
      }),
    );
    expect(props.onunguide).toHaveBeenCalledOnce();
    expect(props.onwatch).toHaveBeenCalledWith("c1", "News");
  });

  it("lists the channels and the guide with nothing to watch where no browser plays", () => {
    drawn({
      onwatch: undefined,
      guide: { at: "answered", value: kitsGuide },
    });
    expect(screen.getAllByText("News")).not.toHaveLength(0);
    for (const name of ["News", "Nature"]) {
      expect(
        screen.queryByRole("button", { name: m.member_live_watch({ name }) }),
      ).toBeNull();
    }
    expect(
      screen.getByRole("button", { name: m.member_live_guide() }),
    ).toBeInTheDocument();
  });

  it("keeps a channel already playing in sight, so it is never played unseen", () => {
    drawn({
      listed: [],
      screen: {
        at: "declined",
        id: "c1",
        name: "News",
        said: "This channel stopped.",
      },
    });
    expect(screen.getByRole("dialog", { name: "News" })).toBeInTheDocument();
  });
});
