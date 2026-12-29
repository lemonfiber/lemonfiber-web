import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Command from "./Command.svelte";

const up =
  "docker compose --project-name lemonfiber --project-directory /srv/lemonfiber --file /srv/lemonfiber/compose.generated.yml --file /srv/lemonfiber/compose.labels.yml --profile media --profile usenet up --detach --no-recreate";

describe("Command", () => {
  it("is announced by what running it does, and holds the command word for word", () => {
    render(Command, {
      label: "Start without lemonfiber",
      text: up,
      runs: "stack",
    });
    const figure = screen.getByRole("figure", {
      name: "Start without lemonfiber",
    });
    expect(figure).toHaveTextContent(up);
    expect(screen.getByText(up).tagName).toBe("CODE");
  });

  it("says beside it what there is to know before running it", () => {
    render(Command, { label: "Start", text: up, notes: ["For bash."] });
    expect(screen.getByText("For bash.")).toBeVisible();
  });

  it.each([
    ["lemonfiber seed", undefined, true],
    ["lemonfiber seed; other", undefined, false],
    [up, "stack", true],
    [up, undefined, false],
    ["docker stop 3f2a9c0b1d4e", "stop", true],
    ["docker stop plex", "stop", false],
  ] as const)(
    "draws %j, run as %s, as a command: %s",
    (text, runs, command) => {
      render(Command, { label: "Run it", text, runs, notes: ["For bash."] });
      expect(screen.getByText(text).tagName).toBe(command ? "CODE" : "P");
      expect(screen.queryByRole("figure") !== null).toBe(command);
      expect(screen.getByText("Run it")).toBeVisible();
      expect(screen.getByText("For bash.")).toBeVisible();
    },
  );
});
