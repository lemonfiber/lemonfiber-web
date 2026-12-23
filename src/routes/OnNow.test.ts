import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import OnNow from "./OnNow.svelte";
import { kitsChannels } from "../api/channels";
import { markedToMembers } from "../api/obstacles";
import * as m from "../paraglide/messages.js";

describe("the live TV channels a member may watch", () => {
  it("shows each channel the read listed with what is on it now", () => {
    render(OnNow, {
      channels: kitsChannels.channels,
      onwatch: vi.fn(),
      onguide: vi.fn(),
    });

    const list = screen.getByRole("list", { name: m.member_live_title() });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("1");
    expect(rows[0]).toHaveTextContent("News");
    expect(rows[0]).toHaveTextContent(m.member_live_now({ title: "Morning" }));
    expect(rows[1]).toHaveTextContent("Nature");
    expect(rows[1]).toHaveTextContent(m.member_live_nothing_now());
  });

  it("watches the channel pressed, and offers the guide from them", async () => {
    const onwatch = vi.fn();
    const onguide = vi.fn();
    render(OnNow, { channels: kitsChannels.channels, onwatch, onguide });

    await userEvent.click(
      screen.getByRole("button", {
        name: m.member_live_watch({ name: "Nature" }),
      }),
    );
    expect(onwatch).toHaveBeenCalledWith("c2", "Nature");

    await userEvent.click(
      screen.getByRole("button", { name: m.member_live_guide() }),
    );
    expect(onguide).toHaveBeenCalledOnce();
  });

  it("says live TV is not working right now above the channels, which stay", () => {
    render(OnNow, {
      channels: kitsChannels.channels,
      onwatch: vi.fn(),
      onguide: vi.fn(),
      stalled: markedToMembers,
    });

    const panel = screen.getByRole("region", { name: m.member_live_title() });
    expect(within(panel).getByRole("note")).toHaveTextContent(
      markedToMembers.said,
    );
    expect(
      within(panel).getByRole("button", {
        name: m.member_live_watch({ name: "News" }),
      }),
    ).toBeVisible();
  });
});
