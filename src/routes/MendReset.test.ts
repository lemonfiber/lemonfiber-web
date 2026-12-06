import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Checks from "./Checks.svelte";
import { diagnosis } from "./findings";
import { mender, resetMade, resetOffer, resetRead } from "./mended";
import type { Freshness } from "../lib/freshness";
import type { Mender } from "../lib/mending";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 6 };

/** The checks screen, with what can be asked about them beside the findings. */
function mending(over: Partial<Mender> = {}): void {
  render(Checks, {
    diagnosis: { ok: true, value: diagnosis },
    freshness: answered,
    mender: { ...mender, ...over },
  });
}

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.mending_asked() });

const reading = (): HTMLElement =>
  screen.getByRole("region", { name: m.mending_reset_title() });

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

describe("a full reset to lemonfiber's own state", () => {
  it("asks bare for what it would revert when it is pressed", async () => {
    const onask = vi.fn();
    mending({ onask });

    await press(m.action_reset());

    expect(onask).toHaveBeenCalledWith({ doing: "reset" });
  });

  it("is silent while a request is in flight", () => {
    mending({ busy: true });
    expect(
      screen.getByRole("button", { name: m.action_reset() }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("stands the reading for a yes, naming it", () => {
    mending({ work: [resetRead] });
    expect(
      within(reading()).getByText(m.mending_reset_prose({ offer: resetOffer })),
    ).toBeInTheDocument();
  });

  it("says under the reading's record what would be reverted", () => {
    mending({ work: [resetRead] });
    expect(
      within(asked()).getByText(
        m.came_reset_connections({ connections: "sonarr → prowlarr" }),
      ),
    ).toBeInTheDocument();
  });

  it("reverts on a yes under the name its reading gave itself", async () => {
    const onask = vi.fn();
    mending({ work: [resetRead], onask });

    await press(m.action_reset_yes({ offer: resetOffer }));

    expect(onask).toHaveBeenCalledWith({ doing: "reset", offer: resetOffer });
    expect(asked()).toHaveFocus();
  });

  it("holds the yes while a request is in flight", () => {
    mending({ work: [resetRead], busy: true });
    expect(
      screen.getByRole("button", {
        name: m.action_reset_yes({ offer: resetOffer }),
      }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("puts the reading away when it is left as it is", async () => {
    const ondrop = vi.fn();
    mending({ work: [resetRead], ondrop });

    await press(m.action_leave_as_is());

    expect(ondrop).toHaveBeenCalledWith(resetRead.id);
    expect(asked()).toHaveFocus();
  });

  it("stands nothing for a yes once the reset has been carried out", () => {
    mending({ work: [resetMade, resetRead] });
    expect(
      screen.queryByRole("region", { name: m.mending_reset_title() }),
    ).toBeNull();
    expect(within(asked()).getByText(m.came_reset_done())).toBeInTheDocument();
  });
});
