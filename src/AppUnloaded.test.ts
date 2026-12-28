import { render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import App from "./App.svelte";
import { remember, remembered } from "./api/token";
import * as m from "./paraglide/messages.js";

vi.mock("./routes/Setup.svelte", () => {
  throw new Error("nothing answered");
});
vi.mock("./routes/Member.svelte", () => {
  throw new Error("nothing answered");
});

const never = () => new Promise<never>(() => undefined);
const held = ["held", "for", "a", "test"].join("-");

afterEach(() => {
  sessionStorage.clear();
});

it.each([
  ["the console", undefined],
  ["a member's screens", "Kit"],
])(
  "says so where %s did not arrive, and loads the page again when asked to",
  async (_which, member) => {
    remember(sessionStorage, held, member);
    const reloading = vi.fn();
    render(App, {
      at: "http://127.0.0.1:7777",
      store: sessionStorage,
      sending: never,
      fetching: never,
      reloading,
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      m.unloaded_lead(),
    );
    await userEvent.click(
      screen.getByRole("button", { name: m.action_try_again() }),
    );
    expect(reloading).toHaveBeenCalledOnce();
    expect(remembered(sessionStorage)).toBe(held);
  },
);
