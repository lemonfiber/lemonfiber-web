import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Guide from "./Guide.svelte";
import { kitsGuide, ON_AIR } from "../api/channels";
import { markedToMembers } from "../api/obstacles";
import { clockOf } from "../lib/instant";
import * as m from "../paraglide/messages.js";
import { askingToTell } from "../lib/untold";

const HOUR = 3600;

/** The guide drawn as lemonfiber answered it. */
function drawn(onwatch = vi.fn(), onclose = vi.fn()): void {
  render(Guide, {
    guide: { at: "answered", value: kitsGuide },
    now: ON_AIR,
    onwatch,
    onclose,
  });
}

describe("the guide to a member's channels", () => {
  it("shows every channel's programmes in the order they start, a left-out one as a gap", () => {
    drawn();
    const news = screen.getByRole("region", { name: /News/ });
    const slots = within(news).getAllByRole("listitem");

    expect(slots).toHaveLength(3);
    expect(slots[0]).toHaveTextContent("Morning");
    expect(slots[0]).toHaveTextContent(
      m.member_guide_when({
        starts: clockOf(ON_AIR - 600),
        ends: clockOf(ON_AIR + HOUR),
      }),
    );
    expect(slots[1]).toHaveTextContent(m.member_guide_gap());
    expect(slots[2]).toHaveTextContent("Late");
    expect(slots[2]).toHaveTextContent("12");
  });

  it("says a channel lists nothing where the guide holds nothing for it", () => {
    drawn();
    const nature = screen.getByRole("region", { name: /Nature/ });
    expect(nature).toHaveTextContent(m.member_guide_empty());
    expect(within(nature).queryByRole("listitem")).toBeNull();
  });

  it("watches a channel from the guide, and is put away by its close button", async () => {
    const onwatch = vi.fn();
    const onclose = vi.fn();
    drawn(onwatch, onclose);

    await userEvent.click(
      screen.getByRole("button", {
        name: m.member_live_watch({ name: "News" }),
      }),
    );
    expect(onwatch).toHaveBeenCalledWith("c1", "News");

    await userEvent.click(
      screen.getByRole("button", { name: m.member_title_close() }),
    );
    expect(onclose).toHaveBeenCalled();
  });

  it("waits for the guide, says where it lists no channel, and where it could not be read", () => {
    const { unmount } = render(Guide, {
      guide: "asking",
      now: ON_AIR,
      onwatch: vi.fn(),
      onclose: vi.fn(),
    });
    expect(screen.getByText(m.waiting_answer())).toBeInTheDocument();
    unmount();

    const none = render(Guide, {
      guide: { at: "answered", value: { ...kitsGuide, channels: [] } },
      now: ON_AIR,
      onwatch: vi.fn(),
      onclose: vi.fn(),
    });
    expect(screen.getByText(m.member_guide_none())).toBeInTheDocument();
    none.unmount();

    const unread = render(Guide, {
      guide: {
        at: "unanswered",
        problem: { kind: "unreachable", message: "unreachable" },
      },
      now: ON_AIR,
      onwatch: vi.fn(),
      onclose: vi.fn(),
    });
    expect(
      screen.getByText(askingToTell(m.member_guide_unread())),
    ).toBeInTheDocument();
    unread.unmount();

    render(Guide, {
      guide: { at: "declined", said: "Not yours." },
      now: ON_AIR,
      onwatch: vi.fn(),
      onclose: vi.fn(),
    });
    expect(screen.getByText("Not yours.")).toBeInTheDocument();
  });

  it("is put away however the dialog closes", () => {
    const onclose = vi.fn();
    const first = render(Guide, {
      guide: { at: "answered", value: kitsGuide },
      now: ON_AIR,
      onwatch: vi.fn(),
      onclose,
    });
    const dialog = screen.getByRole<HTMLDialogElement>("dialog");
    dialog.dispatchEvent(new Event("close"));
    expect(onclose).toHaveBeenCalledOnce();
    first.unmount();
    expect(dialog.open).toBe(false);

    render(Guide, {
      guide: { at: "answered", value: kitsGuide },
      now: ON_AIR,
      onwatch: vi.fn(),
      onclose,
    });
    const again = screen.getByRole<HTMLDialogElement>("dialog");
    again.close();
    expect(onclose).toHaveBeenCalledTimes(2);
  });

  it("names a channel with no number by its name alone", () => {
    render(Guide, {
      guide: {
        at: "answered",
        value: {
          ...kitsGuide,
          channels: [{ id: "c9", name: "News", programmes: [] }],
        },
      },
      now: ON_AIR,
      onwatch: vi.fn(),
      onclose: vi.fn(),
    });
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(
      /^News$/,
    );
  });

  it("says live TV is not working right now above the guide", () => {
    render(Guide, {
      guide: { at: "answered", value: kitsGuide },
      now: ON_AIR,
      onwatch: vi.fn(),
      onclose: vi.fn(),
      stalled: markedToMembers,
    });

    expect(screen.getByRole("note")).toHaveTextContent(markedToMembers.said);
  });

  it("says nothing of live TV while it works", () => {
    drawn();
    expect(screen.queryByRole("note")).toBeNull();
  });
});
