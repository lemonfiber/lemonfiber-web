import { screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { kitsReading, signedIn } from "./Member.testing";
import { everyRoom, nameOfRoom, type Room } from "../lib/rooms";
import { pathOf } from "../lib/places";
import * as m from "../paraglide/messages.js";

/** The link to a room in the member's menu. */
const roomLink = (room: Room): Promise<HTMLElement> =>
  screen.findByRole("link", { name: new RegExp(nameOfRoom(room)) });

/** Every room in the member's menu marked as the one being shown. */
const marked = (): HTMLElement[] =>
  screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page");

describe("the room a member is shown, marked in the menu", () => {
  beforeEach(() => {
    globalThis.history.replaceState(undefined, "", "/");
  });

  it("is the room whose subject the screen is, whichever address reached it", async () => {
    globalThis.history.replaceState(undefined, "", pathOf("requests"));
    signedIn(kitsReading({}).sending);

    expect(await roomLink("asked")).toHaveAttribute("aria-current", "page");
    expect(marked()).toHaveLength(1);
  });

  it("moves with the member, and marks no room but the one shown", async () => {
    signedIn(kitsReading({}).sending);
    for (const room of everyRoom) {
      await userEvent.click(await roomLink(room));
      expect(await roomLink(room)).toHaveAttribute("aria-current", "page");
      expect(marked()).toHaveLength(1);
    }
  });

  it("marks no room on an address that is none of the member's", async () => {
    globalThis.history.replaceState(undefined, "", pathOf("settings"));
    signedIn(kitsReading({}).sending);

    expect(
      await screen.findByRole("navigation", { name: m.nav_member() }),
    ).toBeInTheDocument();
    expect(marked()).toHaveLength(0);
  });
});
