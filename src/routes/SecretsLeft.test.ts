import { render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { board } from "./Dashboard.testing";
import { enterer } from "./enterings";
import { controls, ran } from "./fixture";
import { startCame } from "./installs";
import Wanting from "./panels/Wanting.svelte";
import Settings from "./Settings.svelte";
import { enveloped, sentTo, walked } from "./setup/Setup.testing";
import { quietStack } from "../api/inflights";
import { enteredKey, tunnelKeyName } from "../api/entered";
import { plugins } from "../api/installs";
import { installed, wouldInstallWaiting } from "../api/plugs";
import { reviewing, setUp } from "../api/setups";
import type { Freshness } from "../lib/freshness";
import type { Waiting } from "../lib/waiting";
import type { Work } from "../lib/work";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };
const typedKey = "an-example-key";

/** A start that left the guard waiting for its key. */
const waiting: Waiting[] = [
  { service: "gluetun", wants: [{ kind: "secret", secret: tunnelKeyName }] },
];
const started = { ...ran, waiting };

const box = (secret: string): HTMLElement =>
  screen.getByLabelText(m.secret_enter_label({ secret }));

const enter = async (secret: string): Promise<void> => {
  await userEvent.type(box(secret), typedKey);
  await userEvent.click(
    screen.getByRole("button", { name: m.action_secret_enter({ secret }) }),
  );
};

describe("a secret a service waits for, where a record names it", () => {
  it("is entered beside the start that left it waiting", async () => {
    const onask = vi.fn();
    board({
      controls: { ...controls, work: [startCame(started)] },
      enterer: { ...enterer, onask },
    });

    expect(box(tunnelKeyName)).toHaveAttribute("type", "password");
    await enter(tunnelKeyName);

    expect(onask).toHaveBeenCalledExactlyOnceWith({
      doing: "settings-secret",
      secret: tunnelKeyName,
      value: typedKey,
    });
    expect(box(tunnelKeyName)).toHaveValue("");
  });

  it("is entered beside the install that left it waiting", async () => {
    const onask = vi.fn();
    const secret = "subtitle-fetch:account-key";
    const made: Work = {
      id: "8",
      doing: "plugin-install",
      scoped: false,
      given: { source: "subtitle-fetch" },
      at: "done",
      job: undefined,
      came: {
        kind: "plugins",
        report: {
          ...plugins,
          install: { ...installed, waiting: wouldInstallWaiting.waiting },
        },
      },
    };
    render(Settings, {
      quality: undefined,
      freshness: answered,
      plugins: { ok: true, value: plugins },
      plugger: {
        work: [made],
        busy: false,
        inflight: quietStack,
        asked: undefined,
        onask: vi.fn(),
        onleave: vi.fn(),
        ondrop: vi.fn(),
      },
      enterer: { ...enterer, onask },
    });
    const records = screen.getByRole("status", { name: m.plug_asked() });
    expect(within(records).getByText(m.waits_heading())).toBeVisible();

    await enter(secret);

    expect(onask).toHaveBeenCalledExactlyOnceWith({
      doing: "settings-secret",
      secret,
      value: typedKey,
    });
  });

  it("is entered on the last page of setup, and its box goes once it is held", async () => {
    const { sent } = walked({
      "/api/setup": reviewing,
      "/api/setup/apply": setUp,
      "/api/actions/up": { envelope: enveloped("lifecycle", started) },
      "/api/actions/settings-secret": {
        envelope: enveloped("settings", enteredKey),
      },
    });
    await screen.findByRole("list", { name: m.wizard_plan_said() });
    await userEvent.click(
      screen.getByRole("button", { name: m.action_wizard_write() }),
    );
    await screen.findByRole("heading", { name: m.wizard_written_title() });
    await userEvent.click(
      screen.getByRole("button", { name: m.action_wizard_start() }),
    );
    await screen.findByLabelText(
      m.secret_enter_label({ secret: tunnelKeyName }),
    );

    await enter(tunnelKeyName);

    expect(
      await screen.findByText(m.came_secret_entered({ secret: tunnelKeyName })),
    ).toBeVisible();
    await waitFor(() => {
      expect(
        screen.queryByLabelText(
          m.secret_enter_label({ secret: tunnelKeyName }),
        ),
      ).toBeNull();
    });
    expect(sentTo(sent, "/api/actions/settings-secret")).toStrictEqual([
      JSON.stringify({ secret: tunnelKeyName, value: typedKey }),
    ]);
    expect(document.body.textContent).not.toContain(typedKey);
  });

  it("has no box where nothing can be asked", () => {
    render(Wanting, { work: startCame(started) });

    expect(
      screen.queryByLabelText(m.secret_enter_label({ secret: tunnelKeyName })),
    ).toBeNull();
  });
});
