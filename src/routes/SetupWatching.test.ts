import { screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { enveloped, sentTo, walked } from "./setup/Setup.testing";
import { fresh, reviewing, setUp } from "../api/setups";
import { backgroundLine, type Background } from "../lib/background";
import { titleOfStep } from "../lib/wizard";
import * as m from "../paraglide/messages.js";

const press = (name: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name }));

describe("whether lemonfiber keeps watch in the background", () => {
  it.each([
    [0, false],
    [1, true],
  ])(
    "is asked with no taken, beside what no means and what no watch prevents, and after %i presses sends %s",
    async (presses, said) => {
      const { sent } = walked({
        "/api/setup": { ...fresh, at: "watch" },
        "/api/setup/answer": reviewing,
      });
      await screen.findByRole("heading", { name: titleOfStep("watch") });
      expect(screen.getByText(m.wizard_watch_prose())).toBeVisible();
      expect(screen.getByText(m.wizard_watch_off())).toBeVisible();
      expect(screen.getByText(m.wizard_watch_first_minutes())).toBeVisible();
      for (let at = 0; at < presses; at += 1) {
        await press(m.wizard_watch_on());
      }
      await press(m.action_wizard_continue());
      await screen.findByRole("heading", { name: titleOfStep("review") });
      expect(sentTo(sent, "/api/setup/answer")).toStrictEqual([
        JSON.stringify({ watch: said }),
      ]);
    },
  );
});

describe("what setup handed to this machine to run in the background", () => {
  const boot: Background = {
    name: "boot",
    standing: "hosted",
    wanted: true,
    command: "lemonfiber hosting install boot",
  };
  const watch: Background = {
    name: "watch",
    standing: "not-hosted",
    wanted: false,
    lacking: "Nothing stops the services.",
    command: "lemonfiber hosting install watch",
  };

  /** The page setup ends on, with `background` as its report says it. */
  async function written(background: readonly Background[]): Promise<void> {
    walked({
      "/api/setup": reviewing,
      "/api/setup/apply": { ...setUp, background: [...background] },
      "/api/actions/up": { envelope: enveloped("lifecycle", {}) },
    });
    await screen.findByRole("list", { name: m.wizard_plan_said() });
    await press(m.action_wizard_write());
    await screen.findByRole("heading", { name: m.wizard_written_title() });
  }

  const listed = (): HTMLElement | null =>
    screen.queryByRole("list", { name: m.wizard_background_said() });

  it("is told by the name of the question, with where each stands, and after a no what does not happen and the command that installs it", async () => {
    await written([boot, watch]);
    const list = listed() ?? expect.fail("both are told");
    expect(within(list).getByText(backgroundLine(boot))).toBeVisible();
    expect(list).toHaveTextContent(titleOfStep("autostart"));
    expect(within(list).getByText(backgroundLine(watch))).toBeVisible();
    expect(list).toHaveTextContent(titleOfStep("watch"));
    expect(within(list).queryByText(m.wizard_background_left())).toBeNull();
    expect(within(list).queryByText(boot.command)).toBeNull();
    const [first, second] = within(list).getAllByRole("listitem");
    expect(first).not.toHaveTextContent("Nothing stops the services.");
    expect(second).toHaveTextContent("Nothing stops the services.");
    expect(
      within(list).getByRole("figure", { name: m.wizard_background_command() }),
    ).toHaveTextContent(watch.command);
  });

  it("says of one that could not be installed why, that setup is done, and the command, and is no error", async () => {
    const why = "The service manager did not answer.";
    await written([boot, { ...watch, wanted: true, why }]);
    const list = listed() ?? expect.fail("both are told");
    const [first, second] = within(list).getAllByRole("listitem");
    expect(first).not.toHaveTextContent(m.wizard_background_left());
    expect(second).toHaveTextContent(m.wizard_background_left());
    expect(second).toHaveTextContent(why);
    expect(
      within(list).getByRole("figure", {
        name: m.wizard_background_command(),
      }),
    ).toHaveTextContent(watch.command);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByRole("button", { name: m.action_wizard_start() }),
    ).toBeEnabled();
  });

  it("says of one that could not be taken off why, and gives no command that installs it", async () => {
    const why = "The service manager did not answer.";
    await written([{ ...watch, standing: "hosted", lacking: null, why }]);
    const list = listed() ?? expect.fail("it is told");
    expect(list).toHaveTextContent(m.wizard_background_stayed());
    expect(list).toHaveTextContent(why);
    expect(list).not.toHaveTextContent(m.wizard_background_left());
    expect(within(list).queryByRole("figure")).toBeNull();
  });

  it("is not told where setup names none", async () => {
    await written([]);
    expect(listed()).toBeNull();
  });
});
