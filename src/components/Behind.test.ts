import { render, screen, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Behind from "./Behind.svelte";
import * as m from "../paraglide/messages.js";

const left = [
  {
    said: "The proxy's routes: the proxy did not answer",
    act: "Start the stack, which tries it again",
    commands: ["lemonfiber up"],
  },
  {
    said: "The outside watcher's monitors: it refused the key",
    act: "Give the watcher a key it takes",
    commands: [],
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

  it("gives several commands one by one, in the order to type them", () => {
    const commands = ["lemonfiber down plex", "lemonfiber seed"];
    render(Behind, { left: [{ said: "Plex.", act: "Type these.", commands }] });

    expect(screen.getByText("Type these.")).toBeVisible();
    for (const [at, command] of commands.entries()) {
      expect(
        screen.getByRole("figure", {
          name: m.left_command({ at: at + 1 }),
        }),
      ).toHaveTextContent(command);
    }
  });

  it("draws what lemonfiber sent as text, never as markup", () => {
    const sent = '<img src="x" onerror="alert(1)">';
    const { container } = render(Behind, {
      left: [{ said: sent, act: sent, commands: [sent] }],
    });
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getAllByText(sent)).toHaveLength(3);
  });

  it("says where to look as text, and never as a command to copy", () => {
    const look = "Look in its log:\n/srv/logs/`plex`.log";
    render(Behind, {
      left: [{ said: "Plex.", act: "See why.", look, commands: [] }],
    });
    expect(screen.queryByRole("figure")).toBeNull();
    expect(screen.getByText(/Look in its log/u).textContent).toBe(look);
  });

  it("draws nothing where nothing is left", () => {
    render(Behind, { left: [] });
    expect(screen.queryByRole("list")).toBeNull();
  });
});
