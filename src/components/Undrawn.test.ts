import { render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { createRawSnippet } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import Panel from "./Panel.svelte";
import Undrawn from "./Undrawn.svelte";
import * as m from "../paraglide/messages.js";

const told = vi.fn();
vi.stubGlobal("reportError", told);

afterEach(() => {
  told.mockClear();
});

/** What cannot be drawn until `cured` says it can. */
function breaking(cured: () => boolean) {
  return createRawSnippet(() => ({
    render: () => {
      if (!cured()) throw new Error("two rows alike");
      return "<p>Drawn</p>";
    },
  }));
}

describe("a part of the page that cannot be drawn", () => {
  it("says so in its own place, and is drawn again when asked to", async () => {
    let cured = false;
    render(Undrawn, { children: breaking(() => cured) });

    expect(screen.getByRole("alert")).toHaveTextContent(m.undrawn());
    expect(told).toHaveBeenCalledOnce();

    cured = true;
    await userEvent.click(
      screen.getByRole("button", { name: m.action_try_again() }),
    );
    expect(screen.getByText("Drawn")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("leaves the panel it is in standing, with its heading", () => {
    render(Panel, {
      title: "Checks",
      freshness: { kind: "never" },
      children: breaking(() => false),
    });

    expect(screen.getByRole("region", { name: "Checks" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
