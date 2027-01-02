import { render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ByCode from "./ByCode.svelte";
import type { Coded, SigningIn } from "../api/admitting";
import { codeAsked, stillWaiting } from "../api/signings";
import { clockOf } from "../lib/instant";
import * as m from "../paraglide/messages.js";
import { askingToTell } from "../lib/untold";

/** Built rather than written, so no scanner reads it as a real one. */
const session = ["a", "session", "secret"].join("-");

/** A door answering each asking in turn, holding at the last. */
function answering(...answers: readonly Coded[]): SigningIn {
  let asked = 0;
  return vi.fn(() => {
    const answer = answers[Math.min(asked, answers.length - 1)];
    asked += 1;
    if (answer === undefined) throw new Error("nothing to answer with");
    return Promise.resolve(answer);
  });
}

/** The section, over a door, with what being let in asks for. */
function opened(
  onask: SigningIn,
  onopen: (token: string, member?: string) => void = vi.fn(),
  pausing: () => Promise<void> = () => Promise.resolve(),
): { unmount: () => void } {
  return render(ByCode, { onask, onopen, pausing });
}

const askFor = async (label: string): Promise<void> => {
  await userEvent.click(screen.getByRole("button", { name: label }));
};

const waitingOn = (code = stillWaiting): Coded => ({ at: "waiting", code });

describe("signing in by a code at the door", () => {
  it("shows the code, where it is approved as a link and a code to scan, and when it lapses", async () => {
    const onask = answering(waitingOn(codeAsked), waitingOn());
    opened(onask, vi.fn(), () => new Promise(() => undefined));

    await askFor(m.wayin_code_ask());

    expect(await screen.findByLabelText(m.wayin_code_said())).toHaveTextContent(
      codeAsked.code ?? "",
    );
    expect(
      screen.getByRole("link", { name: m.wayin_code_open() }),
    ).toHaveAttribute("href", codeAsked.approve_at);
    expect(
      screen.getByRole("img", { name: m.wayin_code_scan() }),
    ).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(
      m.wayin_code_lapses({ when: clockOf(codeAsked.lapses_at) }),
    );
    expect(onask).toHaveBeenCalledExactlyOnceWith();
  });

  it("asks after it with its handle until it was approved, then lets the member in", async () => {
    const onopen = vi.fn();
    const onask = answering(waitingOn(codeAsked), waitingOn(), {
      at: "admitted",
      token: session,
      member: "b41c9e",
    });
    opened(onask, onopen);

    await askFor(m.wayin_code_ask());

    await waitFor(() => {
      expect(onopen).toHaveBeenCalledExactlyOnceWith(session, "b41c9e");
    });
    expect(onask).toHaveBeenLastCalledWith(codeAsked.waiting);
    expect(onask).toHaveBeenCalledTimes(3);
  });

  it("lets the member in where asking for a code already did", async () => {
    const onopen = vi.fn();
    opened(
      answering({ at: "admitted", token: session, member: undefined }),
      onopen,
    );

    await askFor(m.wayin_code_ask());

    expect(onopen).toHaveBeenCalledExactlyOnceWith(session, undefined);
  });

  it("says in lemonfiber's words why there is no code, and offers a new one", async () => {
    const said = "This house signs its members in with a password.";
    opened(answering({ at: "declined", said }));

    await askFor(m.wayin_code_ask());

    expect(await screen.findByText(said)).toBeVisible();
    expect(
      screen.getByRole("button", { name: m.wayin_code_again() }),
    ).toBeVisible();
  });

  it("asks them to tell the operator where nothing was heard, before a code and while one waits", async () => {
    const said = "lemonfiber is not answering.";
    const silent: Coded = { at: "declined", said, unheard: true };
    opened(answering(silent, waitingOn(codeAsked), silent));

    await askFor(m.wayin_code_ask());
    expect(await screen.findByText(askingToTell(said))).toBeVisible();

    await askFor(m.wayin_code_again());
    expect(await screen.findByText(askingToTell(said))).toBeVisible();
  });

  it("puts a code away that lapsed while it was shown, in lemonfiber's words", async () => {
    const said = "That code is no longer waiting. Ask for a new one.";
    opened(answering(waitingOn(codeAsked), { at: "declined", said }));

    await askFor(m.wayin_code_ask());

    expect(await screen.findByText(said)).toBeVisible();
    expect(screen.queryByLabelText(m.wayin_code_said())).toBeNull();
  });

  it("draws no code or address where the answer carried none", async () => {
    opened(answering(waitingOn()), vi.fn(), () => new Promise(() => undefined));

    await askFor(m.wayin_code_ask());

    expect(await screen.findByRole("status")).toBeVisible();
    expect(screen.queryByLabelText(m.wayin_code_said())).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("stops asking once the screen is put away", async () => {
    let wake = (): void => undefined;
    const onask = answering(waitingOn(codeAsked), waitingOn());
    const { unmount } = opened(
      onask,
      vi.fn(),
      () =>
        new Promise((resolve) => {
          wake = resolve;
        }),
    );

    await askFor(m.wayin_code_ask());
    await screen.findByLabelText(m.wayin_code_said());
    unmount();
    wake();
    await Promise.resolve();

    expect(onask).toHaveBeenCalledOnce();
  });
});
