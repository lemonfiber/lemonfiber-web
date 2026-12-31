import { render, screen, waitFor, within } from "@testing-library/svelte";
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
import { cheapStaged, cheapApplied } from "../api/configs";
import { household, leaving, updates } from "../api/leavings";
import * as m from "../paraglide/messages.js";

/** Where the settings screen reads what leaves this machine. */
const outbound = "/api/outbound";

/** The stream is never opened in these, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

/**
 * The settings screen, reading what leaves this machine, against a stack that
 * answers each change it is asked for as it is told; and the outbound panel,
 * once its first request is drawn.
 */
async function outboundPanel(
  sent: Asked,
  changing: readonly Says[] = [],
): Promise<HTMLElement> {
  globalThis.history.replaceState(undefined, "", "/settings");
  const sending = stack(
    {
      acting: { "config-set": changing },
      becoming: [],
      reading: {
        [outbound]: { status: 200, body: enveloped("outbound", leaving) },
      },
    },
    sent,
  );
  render(Console, {
    reaching: { at: here, token: key, sending, fetching: silent },
    onrefused: vi.fn(),
    pausing: () => Promise.resolve(),
  });
  const panel = await screen.findByRole("region", {
    name: m.panel_outbound(),
  });
  await within(panel).findByRole("heading", { name: updates.purpose });
  return panel;
}

describe("what leaves this machine, from the settings screen", () => {
  it("is read on the way in, with the other settings", async () => {
    const sent = fresh();
    const panel = await outboundPanel(sent);
    expect(
      within(panel).getByRole("heading", { name: updates.purpose }),
    ).toBeVisible();
    expect(times(sent, outbound)).toBe(1);
  });
});

describe("switching one of lemonfiber's own requests", () => {
  it("reviews its setting turned the other way, and changes it on the yes alone", async () => {
    const sent = fresh();
    const panel = await outboundPanel(sent, [
      { status: 200, body: enveloped("config", cheapStaged) },
      { status: 200, body: enveloped("config", cheapApplied) },
    ]);
    const switches = within(panel).getAllByRole("button", {
      name: m.outbound_switch(),
    });
    expect(
      switches.map((one) => one.getAttribute("aria-pressed")),
    ).toStrictEqual([String(updates.allowed), String(household.allowed)]);

    await userEvent.click(switches[0] ?? document.body);
    await waitFor(() => {
      expect(sent.posted.map((one) => one.body)).toStrictEqual([
        JSON.stringify({ key: updates.switch, value: "off", dry_run: true }),
      ]);
    });
    expect(times(sent, outbound)).toBe(1);

    await userEvent.click(
      await screen.findByRole("button", {
        name: m.action_config_yes({ key: updates.switch }),
      }),
    );
    expect(sent.posted.map((one) => one.body).slice(1)).toStrictEqual([
      JSON.stringify({
        key: updates.switch,
        value: "off",
        confirm: true,
        wait: false,
      }),
    ]);
    await waitFor(() => {
      expect(times(sent, outbound)).toBe(2);
    });
  });
});
