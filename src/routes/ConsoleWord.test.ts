import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { Fetching, Sending } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import Console from "./Console.svelte";
import { enveloped, here, key } from "./served";
import { failure, replying } from "../api/bodies";
import { seed, vocabulary } from "../api/vocabularies";
import { entryLines } from "../lib/glossary";
import * as m from "../paraglide/messages.js";

/** The stream is never opened in these, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

/** What lemonfiber says of a word it does not explain. */
const unexplained = "lemonfiber does not explain that word.";

/**
 * A stack whose glossary read lists the fixture's words, and which answers one
 * word asked about as `word` answers it, noting each word asked about.
 */
function explaining(
  word: { status: number; body: string },
  asked: string[],
): Sending {
  return (url) => {
    const at = new URL(url);
    if (at.pathname !== "/api/explain") {
      return Promise.resolve(replying(404, ""));
    }
    const one = at.searchParams.get("word");
    if (one === null) {
      return Promise.resolve(replying(200, enveloped("glossary", vocabulary)));
    }
    asked.push(one);
    return Promise.resolve(replying(word.status, word.body));
  };
}

/** The settings screen over a stack, with what a refused key asks for. */
function opened(sending: Sending, onrefused: () => void = vi.fn()): void {
  globalThis.history.replaceState(undefined, "", "/settings");
  render(Console, {
    reaching: { at: here, token: key, sending, fetching: silent },
    onrefused,
    pausing: () => Promise.resolve(),
  });
}

/** Type a word into the glossary panel and ask about it. */
async function ask(word: string): Promise<HTMLElement> {
  const panel = await screen.findByRole("region", { name: m.panel_words() });
  await userEvent.type(
    within(panel).getByRole("textbox", { name: m.glossary_look_word() }),
    word,
  );
  await userEvent.click(
    within(panel).getByRole("button", { name: m.glossary_look() }),
  );
  return panel;
}

describe("one word asked of lemonfiber, from the settings screen", () => {
  it("asks for the word typed, without the space around it, and shows its entry", async () => {
    const asked: string[] = [];
    opened(explaining({ status: 200, body: enveloped("word", seed) }, asked));

    const panel = await ask("  Seeding ");
    const said = await within(panel).findByRole("status");
    expect(
      within(said).getByRole("heading", { name: seed.word }),
    ).toBeVisible();
    for (const line of entryLines(seed)) {
      expect(said).toHaveTextContent(line);
    }
    expect(asked).toEqual(["Seeding"]);
  });

  it("says in lemonfiber's own words what it does not explain", async () => {
    opened(
      explaining(
        { status: 404, body: enveloped("error", failure(unexplained)) },
        [],
      ),
    );

    const panel = await ask("frobnicate");
    expect(await within(panel).findByRole("status")).toHaveTextContent(
      unexplained,
    );
  });

  it("offers nothing to press, and asks nothing, until a word is typed", async () => {
    const asked: string[] = [];
    opened(explaining({ status: 200, body: enveloped("word", seed) }, asked));
    const panel = await screen.findByRole("region", { name: m.panel_words() });
    expect(
      within(panel).getByRole("button", { name: m.glossary_look() }),
    ).toHaveAttribute("aria-disabled", "true");

    await userEvent.type(
      within(panel).getByRole("textbox", { name: m.glossary_look_word() }),
      "   {Enter}",
    );
    expect(asked).toEqual([]);
  });

  it("hands a refused key on to whoever asks for another", async () => {
    const onrefused = vi.fn();
    opened(explaining({ status: 401, body: "" }, []), onrefused);
    await ask("seeding");
    await vi.waitFor(() => {
      expect(onrefused).toHaveBeenCalled();
    });
  });
});
