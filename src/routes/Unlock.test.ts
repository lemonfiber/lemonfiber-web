import { fireEvent, render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HOUSEHOLD_WORDS } from "@lemonfiber/sdk-ts/contract";
import Unlock from "./Unlock.svelte";
import {
  admitting,
  type Admitting,
  type Arrived,
  type SigningIn,
} from "../api/admitting";
import { codeAsked } from "../api/signings";
import * as m from "../paraglide/messages.js";
import { askingToTell } from "../lib/untold";

/** Built rather than written, so no scanner reads it as a real one. */
const key = ["a", "run", "key"].join("-");
const session = ["a", "session", "secret"].join("-");
const password = ["a", "chosen", "password"].join("-");

const answering = (came: Arrived): Admitting =>
  vi.fn(() => Promise.resolve(came));

const admitted: Arrived = { at: "admitted", token: session, member: undefined };

const doorway = (onsignin: Admitting = answering(admitted)) => {
  const opened = vi.fn();
  render(Unlock, { onopen: opened, onsignin });
  return opened;
};

const signIn = async (said: string, called = ""): Promise<void> => {
  if (called !== "") {
    await userEvent.type(screen.getByLabelText(m.wayin_name_label()), called);
  }
  await userEvent.type(screen.getByLabelText(m.wayin_password_label()), said);
  await userEvent.click(screen.getByRole("button", { name: m.wayin_signin() }));
};

describe("the screen that opens lemonfiber", () => {
  it("says the two things that open it", () => {
    doorway();
    expect(
      screen.getByRole("heading", { level: 1, name: m.member_house() }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: m.wayin_signin_title() }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: m.wayin_key_title() }),
    ).toBeInTheDocument();
  });

  // A household member signs in and never meets the terminal's key unless
  // they ask for it; the operator at the terminal is one press away from it.
  it("folds the terminal's key behind its question while a password is taken", async () => {
    doorway();
    expect(screen.getByText(m.unlock_prose_signin())).toBeVisible();
    expect(screen.getByLabelText(m.unlock_label())).not.toBeVisible();

    await userEvent.click(screen.getByText(m.wayin_key_open()));

    expect(screen.getByLabelText(m.unlock_label())).toBeVisible();
  });

  it("asks for the key first where nothing takes a password, or the key held was turned away", () => {
    const { unmount } = render(Unlock, { onopen: vi.fn() });
    expect(screen.getByText(m.unlock_prose())).toBeVisible();
    expect(screen.getByLabelText(m.unlock_label())).toBeVisible();
    unmount();

    render(Unlock, {
      onopen: vi.fn(),
      onsignin: answering(admitted),
      refused: true,
    });
    expect(screen.getByLabelText(m.unlock_label())).toBeVisible();
  });

  // One form, both kinds of person. Nothing on this screen picks between them.
  it("offers no choice of which kind of person is signing in", () => {
    doorway();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("switch")).toBeNull();
  });
});

describe("handing over a password", () => {
  it("sends no name where none was given", async () => {
    const asked = answering(admitted);
    render(Unlock, { onopen: vi.fn(), onsignin: asked });

    await signIn(password);

    expect(asked).toHaveBeenCalledWith({ name: undefined, password });
  });

  it("sends the name a member signed in under", async () => {
    const asked = answering(admitted);
    render(Unlock, { onopen: vi.fn(), onsignin: asked });

    await signIn(password, "Ada");

    expect(asked).toHaveBeenCalledWith({ name: "Ada", password });
  });

  // Who signed in is lemonfiber's answer, and it is handed on with the session
  // so what is drawn next follows from it rather than from anything chosen here.
  it("hands on the household member the session is for, where it is a member's", async () => {
    const opened = doorway(
      answering({ at: "admitted", token: session, member: "b41c9e" }),
    );

    await signIn(password, "Kit");

    expect(opened).toHaveBeenCalledWith(session, "b41c9e");
  });

  it("hands the session on to whoever keeps it", async () => {
    const opened = doorway();

    await signIn(password);

    expect(opened).toHaveBeenCalledWith(session, undefined);
  });

  // A password is hidden as it is typed, which is the difference between a
  // password and every other box on this screen.
  it("hides the password as it is typed", () => {
    doorway();
    expect(screen.getByLabelText(m.wayin_password_label())).toHaveAttribute(
      "type",
      "password",
    );
  });

  it("signs in on enter, without reaching for the control", async () => {
    const opened = doorway();

    await userEvent.type(
      screen.getByLabelText(m.wayin_password_label()),
      `${password}{Enter}`,
    );

    expect(opened).toHaveBeenCalledWith(session, undefined);
  });

  it("asks for nothing until there is a password to send", async () => {
    const asked = answering(admitted);
    render(Unlock, { onopen: vi.fn(), onsignin: asked });

    await userEvent.click(
      screen.getByRole("button", { name: m.wayin_signin() }),
    );

    expect(asked).not.toHaveBeenCalled();
  });

  // Verifying a password is deliberately expensive, and a form completed again
  // while the first attempt is still out would spend that twice.
  it("sends one attempt while one is still out", async () => {
    let admit: (came: Arrived) => void = () => undefined;
    const asked = vi.fn<Admitting>(
      () =>
        new Promise<Arrived>((resolve) => {
          admit = resolve;
        }),
    );
    const opened = vi.fn();
    render(Unlock, { onopen: opened, onsignin: asked });

    await userEvent.type(
      screen.getByLabelText(m.wayin_password_label()),
      `${password}{Enter}`,
    );
    await fireEvent.submit(
      screen.getByRole("form", { name: m.wayin_signin_title() }),
    );

    expect(asked).toHaveBeenCalledTimes(1);

    admit(admitted);
    await vi.waitFor(() => {
      expect(opened).toHaveBeenCalledWith(session, undefined);
    });
  });

  // The whole of what the reader may know: two credentials open this door, and
  // naming the half that failed would say which accounts exist.
  it("says the pair was not recognised, and not which half", async () => {
    render(Unlock, {
      onopen: vi.fn(),
      onsignin: answering({ at: "not-recognised" }),
    });

    await signIn(password, "Ada");

    expect(await screen.findByRole("status")).toHaveTextContent(
      m.wayin_not_recognised_lead(),
    );
    expect(screen.queryByText(/Ada/)).toBeNull();
  });

  it("answers in the same words whatever the reason, and always says what to do when sure of both", async () => {
    const reasons = [
      "That was not the password.",
      "This account is locked until 21:40.",
      "This account is switched off.",
      "There is nobody by that name.",
    ];
    const shown: string[] = [];
    for (const said of reasons) {
      const { unmount } = render(Unlock, {
        onopen: vi.fn(),
        onsignin: (offered: Parameters<Admitting>[0]) =>
          admitting(
            {
              at: "http://127.0.0.1:7777",
              sending: () =>
                Promise.resolve({
                  ok: false,
                  status: 401,
                  text: () => Promise.resolve(said),
                }),
            },
            offered,
          ),
      });
      await signIn(password, "Ada");
      shown.push((await screen.findByRole("status")).textContent);
      expect(screen.queryByText(said)).toBeNull();
      unmount();
    }
    expect(new Set(shown).size).toBe(1);
    expect(shown[0]).toContain(m.wayin_not_recognised_prose());
    expect(shown[0]).toContain(
      "If you are sure of both, wait a few minutes and try again, or ask whoever invited you.",
    );
  });

  // The refusal says how long is left, so a reader waits rather than retrying
  // into the limit and extending it.
  it("says what lemonfiber said where it would not open the page", async () => {
    const said = "Too many answers. Try again in 4 minutes.";
    render(Unlock, {
      onopen: vi.fn(),
      onsignin: answering({ at: "declined", said }),
    });

    await signIn(password);

    expect(await screen.findByRole("alert")).toHaveTextContent(said);
  });

  it("asks somebody who gave a name to tell the operator where nothing was heard, and not the operator themselves", async () => {
    const said = "lemonfiber is not answering.";
    const silent = answering({ at: "declined", said, unheard: true });
    const { unmount } = render(Unlock, { onopen: vi.fn(), onsignin: silent });
    await signIn(password, "Kit");
    expect(await screen.findByText(askingToTell(said))).toBeVisible();
    unmount();

    render(Unlock, { onopen: vi.fn(), onsignin: silent });
    await signIn(password);
    expect(await screen.findByText(said)).toBeVisible();
  });

  it("drops a refusal the next attempt has not earned", async () => {
    const asked = vi
      .fn<Admitting>()
      .mockResolvedValueOnce({ at: "not-recognised" })
      .mockResolvedValueOnce(admitted);
    const opened = vi.fn();
    render(Unlock, { onopen: opened, onsignin: asked });

    await signIn(password);
    expect(await screen.findByRole("status")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: m.wayin_signin() }),
    );

    expect(opened).toHaveBeenCalledWith(session, undefined);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("says nothing was refused before anything was sent", () => {
    doorway();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("handing over the key a run printed", () => {
  // The key opens this run as the operator: it is hidden as it is pasted, and
  // nothing the browser keeps may remember it for whoever sits here next.
  it("hides the key, and asks the browser to keep nothing of it", () => {
    doorway();
    const box = screen.getByLabelText(m.unlock_label());
    expect(box).toHaveAttribute("type", "password");
    expect(box).toHaveAttribute("autocomplete", "off");
    expect(box).toHaveAttribute("autocapitalize", "none");
  });

  it("hands over the key it was given", async () => {
    const opened = doorway();

    await userEvent.type(screen.getByLabelText(m.unlock_label()), key);
    await userEvent.click(
      screen.getByRole("button", { name: m.unlock_open() }),
    );

    expect(opened).toHaveBeenCalledWith(key);
  });

  // A key is copied off a terminal, and what comes with it is whitespace.
  it("drops what was pasted around it", async () => {
    const opened = doorway();

    await userEvent.type(screen.getByLabelText(m.unlock_label()), `  ${key}  `);
    await userEvent.click(
      screen.getByRole("button", { name: m.unlock_open() }),
    );

    expect(opened).toHaveBeenCalledWith(key);
  });

  it("hands over the key on enter, without reaching for the control", async () => {
    const opened = doorway();

    await userEvent.type(
      screen.getByLabelText(m.unlock_label()),
      `${key}{Enter}`,
    );

    expect(opened).toHaveBeenCalledWith(key);
  });

  it("asks for nothing on an empty box", async () => {
    const opened = doorway();

    await userEvent.click(
      screen.getByRole("button", { name: m.unlock_open() }),
    );

    expect(opened).not.toHaveBeenCalled();
  });

  // A page nothing answers a password for is still opened by the key, and does
  // not offer a form nothing is listening to.
  it("is the whole screen where no password is answered", () => {
    render(Unlock, { onopen: vi.fn() });

    expect(screen.getByLabelText(m.unlock_label())).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 2, name: m.wayin_signin_title() }),
    ).toBeNull();
  });
});

describe("arriving because a run turned the console away", () => {
  // Which of the two reasons this screen is here is what it says, and one of
  // them is the only account a reader gets of a console that vanished.
  it("says what the run stopped taking, whichever it was", () => {
    render(Unlock, { onopen: vi.fn(), refused: true });

    expect(screen.getByRole("alert")).toHaveTextContent(
      m.unlock_refused_lead(),
    );
    expect(screen.getByText(m.unlock_refused_prose())).toBeInTheDocument();
  });

  it("says nothing of the sort where nothing was refused", () => {
    doorway();

    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("arriving because lemonfiber turned a household member away", () => {
  const said = "This request carried no token or session this run admits.";

  // A member removed from the household is told they have been signed out, in
  // the words lemonfiber turned them away with, rather than the operator's
  // account of a key.
  it("says they have been signed out, in lemonfiber's words", () => {
    render(Unlock, { onopen: vi.fn(), refused: true, said });

    expect(screen.getByRole("alert")).toHaveTextContent(
      m.unlock_signed_out_lead(),
    );
    expect(screen.getByText(said)).toBeInTheDocument();
    expect(screen.queryByText(m.unlock_refused_prose())).toBeNull();
  });

  // The page they were reading is gone, and the reader is stood at the top of
  // the one that replaced it.
  it("stands the reader at the top of the door", () => {
    render(Unlock, { onopen: vi.fn(), refused: true, said });

    expect(
      screen.getByRole("heading", { level: 1, name: m.member_house() }),
    ).toHaveFocus();
  });
});

/** A door that answers a code to approve, and keeps it waiting. */
const coding: SigningIn = () =>
  Promise.resolve({ at: "waiting", code: codeAsked });

describe("signing in by a code at the door", () => {
  it("is offered where the door answers it, and not otherwise", () => {
    const { unmount } = render(Unlock, { onopen: vi.fn() });
    expect(
      screen.queryByRole("heading", { name: m.wayin_code_title() }),
    ).toBeNull();
    unmount();

    render(Unlock, { onopen: vi.fn(), onsigningin: coding });
    expect(
      screen.getByRole("heading", { level: 2, name: m.wayin_code_title() }),
    ).toBeVisible();
  });
});

describe("the door, read by the household", () => {
  const forbidden = [...HOUSEHOLD_WORDS.names, ...HOUSEHOLD_WORDS.terms];

  const named = (root: HTMLElement): string[] => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const parts: string[] = [];
    while (walker.nextNode()) parts.push(walker.currentNode.textContent ?? "");
    const said = ` ${parts
      .join(" ")
      .toLowerCase()
      .split(/[^\p{L}\p{N}']+/u)
      .join(" ")} `;
    return forbidden.filter((word) => said.includes(` ${word} `));
  };

  it("names no service and no term of how the house runs, however it is reached", async () => {
    const shown: string[][] = [];
    for (const props of [
      { onsignin: answering(admitted) },
      {},
      { refused: true },
      { refused: true, onsignin: answering(admitted) },
    ]) {
      const { container, unmount } = render(Unlock, {
        onopen: vi.fn(),
        ...props,
      });
      shown.push(named(container));
      unmount();
    }
    const { container, unmount: done } = render(Unlock, {
      onopen: vi.fn(),
      onsignin: answering({ at: "declined", said: "" }),
    });
    await signIn(password);
    await screen.findByText(m.wayin_declined_lead());
    shown.push(named(container));
    done();

    const coded = render(Unlock, {
      onopen: vi.fn(),
      onsigningin: coding,
      pausing: () => new Promise(() => undefined),
    });
    await userEvent.click(
      screen.getByRole("button", { name: m.wayin_code_ask() }),
    );
    await screen.findByLabelText(m.wayin_code_said());
    shown.push(named(coded.container));

    expect(shown.flat()).toEqual([]);
  });
});
