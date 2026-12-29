import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Restored from "./panels/Restored.svelte";
import type { Freshness } from "../lib/freshness";
import type { Choice, Restored as Read } from "../lib/restored";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

const restored: Read = {
  why: "bo can still sign in",
  remedy: "Let bo back in, or restore another backup",
  stuck: [
    { name: "bo", why: "The media server answered 500.", may_return: true },
    { name: "cas", why: "It opens without a password.", may_return: false },
  ],
  back: [
    { name: "zoe", administers: true, may_keep_out: false },
    { name: "ana", administers: false, may_keep_out: true },
  ],
};

const letIn: Choice = {
  name: "bo",
  choice: "household-let-in",
  done: false,
  said: "The password bo had when the backup was made opens it again.",
  offer: "let-in:77f0",
};

/** The panel, over what the newest choice came to. */
function drawn(over: Partial<Parameters<typeof Restored>[1]> = {}): {
  onask: ReturnType<typeof vi.fn>;
  onleave: ReturnType<typeof vi.fn>;
} {
  const onask = vi.fn();
  const onleave = vi.fn();
  render(Restored, {
    restored,
    came: undefined,
    busy: false,
    onask,
    onleave,
    freshness: answered,
    ...over,
  });
  return { onask, onleave };
}

const part = (name: string): HTMLElement =>
  screen.getByRole("region", { name });

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.restored_asked() });

const press = (name: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name }));

describe("who a restore brings back into the household", () => {
  it("names each who could not be kept out with why, and offers letting in only who may return", () => {
    drawn();
    const stuck = part(m.restored_stuck_title());
    expect(
      within(stuck).getByText("The media server answered 500."),
    ).toBeVisible();
    expect(
      within(stuck).getByText("It opens without a password."),
    ).toBeVisible();
    expect(
      within(stuck)
        .getAllByRole("button")
        .map((one) => one.textContent.trim()),
    ).toStrictEqual([m.action_let_in({ name: "bo" })]);
    expect(
      screen.getByText(m.restored_clause({ clause: restored.why ?? "" })),
    ).toBeVisible();
  });

  it("names everybody who comes back in the order given, tells who administers, and offers keeping out only who may be", () => {
    drawn();
    const back = part(m.restored_back_title());
    const [first, second] = within(back).getAllByRole("listitem");
    expect(first).toHaveTextContent("zoe");
    expect(first).toHaveTextContent(m.restored_administers());
    expect(second).toHaveTextContent("ana");
    expect(second).not.toHaveTextContent(m.restored_administers());
    expect(within(back).getByText(m.restored_back_prose())).toBeVisible();
    expect(
      within(back)
        .getAllByRole("button")
        .map((one) => one.textContent.trim()),
    ).toStrictEqual([m.action_keep_out({ name: "ana" })]);
  });

  it("asks about one person first, with nothing agreed", async () => {
    const { onask } = drawn();
    await press(m.action_keep_out({ name: "ana" }));
    expect(onask).toHaveBeenCalledExactlyOnceWith({
      doing: "household-keep-out",
      name: "ana",
    });
    expect(asked()).toHaveFocus();
    await press(m.action_let_in({ name: "bo" }));
    expect(onask).toHaveBeenLastCalledWith({
      doing: "household-let-in",
      name: "bo",
    });
  });

  it("says what would follow above the yes, and the yes carries the offer that was shown", async () => {
    const { onask } = drawn({ came: letIn });
    const reading = within(asked()).getByRole("region", {
      name: m.restored_let_in_title({ name: "bo" }),
    });
    expect(within(reading).getByText(letIn.said)).toBeVisible();
    await press(m.action_let_in_yes({ name: "bo" }));
    expect(onask).toHaveBeenCalledExactlyOnceWith({
      doing: "household-let-in",
      name: "bo",
      offer: "let-in:77f0",
    });
  });

  it("puts a reading away with nothing done", async () => {
    const { onask, onleave } = drawn({
      came: { ...letIn, name: "ana", choice: "household-keep-out" },
    });
    expect(
      screen.getByRole("button", {
        name: m.action_keep_out_yes({ name: "ana" }),
      }),
    ).toBeVisible();
    expect(
      screen.getByText(m.restored_keep_out_title({ name: "ana" })),
    ).toBeVisible();
    await press(m.action_leave_as_is());
    expect(onleave).toHaveBeenCalledOnce();
    expect(onask).not.toHaveBeenCalled();
  });

  it("says what a choice made came to, and offers no yes to it", () => {
    drawn({
      came: { ...letIn, done: true, offer: null, next: "Start the stack." },
    });
    expect(within(asked()).getByText(letIn.said)).toBeVisible();
    expect(within(asked()).getByText("Start the stack.")).toBeVisible();
    expect(within(asked()).queryByRole("button")).toBeNull();
  });

  it("asks nothing while something asked for is still going", () => {
    drawn({ busy: true, came: letIn });
    for (const name of [
      m.action_let_in({ name: "bo" }),
      m.action_keep_out({ name: "ana" }),
      m.action_let_in_yes({ name: "bo" }),
    ]) {
      expect(screen.getByRole("button", { name })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    }
  });

  it("draws neither list where nobody is on it", () => {
    drawn({ restored: {} });
    for (const name of [m.restored_stuck_title(), m.restored_back_title()]) {
      expect(screen.queryByRole("region", { name })).toBeNull();
    }
    expect(asked()).toBeEmptyDOMElement();
  });
});
