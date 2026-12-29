import { render, screen, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Behind from "./Behind.svelte";
import * as m from "../paraglide/messages.js";

const left = [
  {
    said: "The proxy's routes: the proxy did not answer",
    act: "Start the stack, which tries it again",
    command: "lemonfiber up",
  },
  {
    said: "The outside watcher's monitors: it refused the key",
    act: "Give the watcher a key it takes",
    command: undefined,
  },
];

describe("Behind", () => {
  it("says each thing left with what to do about it, and holds its command whole", () => {
    render(Behind, { left });

    const [first, second, ...rest] = within(
      screen.getByRole("list", { name: m.left_heading() }),
    ).getAllByRole("listitem");
    expect(rest).toEqual([]);
    expect(first).toHaveTextContent("The proxy's routes");
    expect(
      screen.getByRole("figure", {
        name: "Start the stack, which tries it again",
      }),
    ).toHaveTextContent("lemonfiber up");
    expect(second).toHaveTextContent("Give the watcher a key it takes");
    expect(screen.getAllByRole("figure")).toHaveLength(1);
  });

  it("draws what lemonfiber sent as text, never as markup", () => {
    const sent = '<img src="x" onerror="alert(1)">';
    const { container } = render(Behind, {
      left: [{ said: sent, act: sent, command: sent }],
    });
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getAllByText(sent)).toHaveLength(3);
  });

  it("draws nothing where nothing is left", () => {
    render(Behind, { left: [] });
    expect(screen.queryByRole("list")).toBeNull();
  });
});
