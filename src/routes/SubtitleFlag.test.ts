import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SubtitleFlag from "./SubtitleFlag.svelte";
import * as m from "../paraglide/messages.js";

const household = ["Dutch", "English"];

function drawn(
  languages: readonly string[],
  onflag = vi.fn(() => Promise.resolve(m.member_subtitle_looking())),
): typeof onflag {
  render(SubtitleFlag, { id: "e2", name: "2. Heat", languages, onflag });
  return onflag;
}

const wrong = (): HTMLElement =>
  screen.getByRole("button", { name: m.member_subtitle_wrong() });

const offered = (): HTMLElement =>
  screen.getByRole("group", {
    name: m.member_subtitle_which({ name: "2. Heat" }),
  });

describe("a wrong subtitle, flagged", () => {
  it("is not offered where the household wants no language", () => {
    drawn([]);
    expect(
      screen.queryByRole("button", { name: m.member_subtitle_wrong() }),
    ).not.toBeInTheDocument();
  });

  it("offers the household's languages by name, most wanted first", async () => {
    drawn(household);
    await userEvent.click(wrong());
    const names = within(offered())
      .getAllByRole("button")
      .map((button) => button.textContent.trim());
    expect(names).toEqual([...household, m.member_subtitle_keep()]);
    expect(screen.getByText(m.member_subtitle_pick())).toBeVisible();
  });

  it("flags the one picked, by its name, and says what came of it", async () => {
    const onflag = drawn(household);
    await userEvent.click(wrong());
    await userEvent.click(
      within(offered()).getByRole("button", { name: "English" }),
    );
    expect(onflag).toHaveBeenCalledExactlyOnceWith("e2", "English");
    expect(await screen.findByRole("status")).toHaveTextContent(
      m.member_subtitle_looking(),
    );
    expect(wrong()).toBeInTheDocument();
  });

  it("is put away again where the member changes their mind", async () => {
    const onflag = drawn(household);
    await userEvent.click(wrong());
    await userEvent.click(
      within(offered()).getByRole("button", { name: m.member_subtitle_keep() }),
    );
    expect(onflag).not.toHaveBeenCalled();
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("clears what the last flag came to when asked again", async () => {
    drawn(household);
    await userEvent.click(wrong());
    await userEvent.click(
      within(offered()).getByRole("button", { name: "Dutch" }),
    );
    await screen.findByRole("status");
    await userEvent.click(wrong());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
