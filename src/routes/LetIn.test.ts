import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import LetIn from "./LetIn.svelte";
import { markedToMembers } from "../api/obstacles";
import * as m from "../paraglide/messages.js";

function drawn(
  onapprove = vi.fn<(code: string) => Promise<string>>(() =>
    Promise.resolve(m.member_device_in()),
  ),
): typeof onapprove {
  render(LetIn, { onapprove });
  return onapprove;
}

const box = (): HTMLElement =>
  screen.getByRole("textbox", { name: m.member_device_code() });

const press = (): HTMLElement =>
  screen.getByRole("button", { name: m.member_device_let_in() });

describe("another device, let in by its code", () => {
  it("asks for one code, and cannot be pressed until one is typed", async () => {
    const onapprove = drawn();
    expect(
      screen.getByRole("region", { name: m.member_device_title() }),
    ).toBeVisible();
    expect(press()).toHaveAttribute("aria-disabled", "true");
    await userEvent.type(box(), "   {Enter}");
    expect(press()).toHaveAttribute("aria-disabled", "true");
    expect(onapprove).not.toHaveBeenCalled();
  });

  it("sends the code as it was typed, says what came of it, and empties the box", async () => {
    const onapprove = drawn();
    await userEvent.type(box(), " 482913 ");
    await userEvent.click(press());

    expect(onapprove).toHaveBeenCalledWith("482913");
    expect(await screen.findByRole("status")).toHaveTextContent(
      m.member_device_in(),
    );
    expect(box()).toHaveValue("");
    expect(press()).toHaveAttribute("aria-disabled", "true");
  });

  it("is sent from the keyboard too", async () => {
    const onapprove = drawn();
    await userEvent.type(box(), "AB12{Enter}");
    expect(onapprove).toHaveBeenCalledWith("AB12");
  });

  it("is not pressed twice while a code is being asked with", async () => {
    let answer: (said: string) => void = () => undefined;
    const onapprove = drawn(
      vi.fn<(code: string) => Promise<string>>(
        () =>
          new Promise<string>((resolve) => {
            answer = resolve;
          }),
      ),
    );
    await userEvent.type(box(), "482913");
    await userEvent.click(press());
    expect(press()).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(press());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    answer(m.member_device_not_in());
    expect(await screen.findByRole("status")).toHaveTextContent(
      m.member_device_not_in(),
    );
    expect(onapprove).toHaveBeenCalledTimes(1);
  });

  it("says signing a device in is not working right now above the box, which stays", async () => {
    const onapprove = vi.fn<(code: string) => Promise<string>>(() =>
      Promise.resolve(m.member_device_in()),
    );
    render(LetIn, { onapprove, stalled: markedToMembers });

    const panel = screen.getByRole("region", { name: m.member_device_title() });
    expect(within(panel).getByRole("note")).toHaveTextContent(
      `${markedToMembers.said} ${markedToMembers.remedy}`,
    );
    await userEvent.type(box(), "482913{Enter}");
    expect(onapprove).toHaveBeenCalledWith("482913");
  });

  it("says nothing of signing in while it works", () => {
    drawn();
    expect(screen.queryByRole("note")).toBeNull();
  });
});
