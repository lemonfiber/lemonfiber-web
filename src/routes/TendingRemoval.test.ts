import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Requests from "./Requests.svelte";
import { household } from "./house";
import { departureOffer, madeRemoval, readRemoval, tender } from "./tended";
import type { Freshness } from "../lib/freshness";
import type { Tender } from "../lib/tending";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 4 };

/** The requests screen, with the household run from it. */
function tending(over: Partial<Tender> = {}): void {
  render(Requests, {
    household: { ok: true, value: household },
    freshness: answered,
    tender: { ...tender, ...over },
  });
}

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.tending_asked() });

const reading = (): HTMLElement =>
  screen.getByRole("region", { name: m.departure_title({ name: "Kit" }) });

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

describe("taking somebody out of the household", () => {
  it("asks what it would cost under their name when it is pressed", async () => {
    const onask = vi.fn();
    tending({ onask });

    await press(m.action_remove_member({ name: "Kit" }));

    expect(onask).toHaveBeenCalledWith({ doing: "remove", name: "Kit" });
  });

  it("is silent while a request is in flight", () => {
    tending({ busy: true });
    expect(
      screen.getByRole("button", {
        name: m.action_remove_member({ name: "Kit" }),
      }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("stands the reading for a yes, naming it", () => {
    tending({ work: [readRemoval] });
    expect(
      within(reading()).getByText(m.departure_prose({ offer: departureOffer })),
    ).toBeInTheDocument();
  });

  it("says under the reading's record what would go, the watch history in the stack's words", () => {
    tending({ work: [readRemoval] });
    expect(
      within(asked()).getByText(m.came_remove_requests_would({ count: 3 })),
    ).toBeInTheDocument();
    expect(
      within(asked()).getByText(
        "Their watch history goes with the account, and cannot be got back.",
      ),
    ).toBeInTheDocument();
  });

  it("removes on a yes under the name its reading gave itself", async () => {
    const onask = vi.fn();
    tending({ work: [readRemoval], onask });

    await press(m.action_remove_member_yes({ offer: departureOffer }));

    expect(onask).toHaveBeenCalledWith({
      doing: "remove",
      name: "Kit",
      offer: departureOffer,
    });
    expect(asked()).toHaveFocus();
  });

  it("holds the yes while a request is in flight", () => {
    tending({ work: [readRemoval], busy: true });
    expect(
      screen.getByRole("button", {
        name: m.action_remove_member_yes({ offer: departureOffer }),
      }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("puts the reading away when it is left as it is", async () => {
    const ondrop = vi.fn();
    tending({ work: [readRemoval], ondrop });

    await press(m.action_leave_as_is());

    expect(ondrop).toHaveBeenCalledWith(readRemoval.id);
    expect(asked()).toHaveFocus();
  });

  it("stands nothing for a yes once they are out", () => {
    tending({ work: [madeRemoval, readRemoval] });
    expect(
      screen.queryByRole("region", {
        name: m.departure_title({ name: "Kit" }),
      }),
    ).toBeNull();
    expect(
      within(asked()).getByText(m.came_remove_both({ name: "Kit" })),
    ).toBeInTheDocument();
  });
});
