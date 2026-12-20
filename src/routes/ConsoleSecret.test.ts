import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { Fetching } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import Console from "./Console.svelte";
import {
  enveloped,
  fresh,
  here,
  key,
  stack,
  times,
  type Asked,
  type Says,
} from "./served";
import { enteredKey, tunnelKeyName } from "../api/entered";
import { values } from "../api/values";
import * as m from "../paraglide/messages.js";

/** Where the settings screen reads the settings the services read. */
const settings = "/api/settings";

/** What the operator types, which nothing may show or keep. */
const typedKey = "an-example-key";

/** The stream is never opened in these, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

/** The settings screen, against a stack whose secret entry answers as told. */
function entering(asked: Asked, answers: readonly Says[]): void {
  globalThis.history.replaceState(undefined, "", "/settings");
  const sending = stack(
    {
      acting: { "settings-secret": answers },
      becoming: [],
      reading: {
        [settings]: { status: 200, body: enveloped("settings", values) },
      },
    },
    asked,
  );
  render(Console, {
    reaching: { at: here, token: key, sending, fetching: silent },
    onrefused: vi.fn(),
    pausing: () => Promise.resolve(),
  });
}

/** The box the guard's key is typed into, once the settings are read. */
const box = async (): Promise<HTMLInputElement> => {
  const panel = await screen.findByRole("region", { name: m.values_title() });
  const found = await within(panel).findByLabelText(
    m.secret_enter_label({ secret: tunnelKeyName }),
  );
  if (!(found instanceof HTMLInputElement)) {
    return expect.fail("the secret is typed into an input");
  }
  return found;
};

/** Where what entering a secret came to is answered. */
const entered = (): HTMLElement =>
  screen.getByRole("status", { name: m.secret_entered() });

/** Type the key and send it. */
async function typeAndEnter(): Promise<HTMLInputElement> {
  const typed = await box();
  await userEvent.type(typed, typedKey);
  await userEvent.click(
    screen.getByRole("button", {
      name: m.action_secret_enter({ secret: tunnelKeyName }),
    }),
  );
  return typed;
}

describe("a secret a service waits for, from the settings screen", () => {
  it("is typed into a box that hides it and nothing the browser keeps remembers", async () => {
    entering(fresh(), []);
    const typed = await box();
    expect(typed.type).toBe("password");
    expect(typed.autocomplete).toBe("off");
    expect(typed).toHaveAttribute("spellcheck", "false");
  });

  it("sends the secret and its value in the body once, with nothing read first, and reads the settings again", async () => {
    const sent = fresh();
    entering(sent, [{ status: 200, body: enveloped("settings", enteredKey) }]);

    await typeAndEnter();

    expect(
      await within(entered()).findByText(
        m.came_secret_entered({ secret: tunnelKeyName }),
      ),
    ).toBeInTheDocument();
    expect(sent.posted).toStrictEqual([
      {
        at: "/api/actions/settings-secret",
        body: JSON.stringify({ secret: tunnelKeyName, value: typedKey }),
      },
    ]);
    expect(times(sent, settings)).toBe(2);
  });

  it("empties the box as it sends, and shows the value nowhere after", async () => {
    entering(fresh(), [
      { status: 200, body: enveloped("settings", enteredKey) },
    ]);

    const typed = await typeAndEnter();

    await within(entered()).findByText(
      m.came_secret_entered({ secret: tunnelKeyName }),
    );
    expect(typed.value).toBe("");
    expect(document.body.textContent).not.toContain(typedKey);
    for (const input of document.querySelectorAll("input")) {
      expect(input.value).not.toBe(typedKey);
    }
  });

  it("says a refusal in lemonfiber's words, and keeps the value nowhere", async () => {
    const refused = `${tunnelKeyName} already holds a value.`;
    entering(fresh(), [{ status: 409, body: refused }]);

    await typeAndEnter();

    expect(await within(entered()).findByText(refused)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain(typedKey);
    expect((await box()).value).toBe("");
  });

  it("sends nothing while the box is empty", async () => {
    const sent = fresh();
    entering(sent, []);
    await box();
    await userEvent.click(
      screen.getByRole("button", {
        name: m.action_secret_enter({ secret: tunnelKeyName }),
      }),
    );
    expect(sent.posted).toStrictEqual([]);
  });
});
