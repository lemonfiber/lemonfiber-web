import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Settings from "./Settings.svelte";
import { keyer } from "./keyings";
import { clearRead, valuer } from "./valuings";
import { values } from "../api/values";
import { vendorNote } from "../api/keylists";
import type { Freshness } from "../lib/freshness";
import type { Valuer } from "../lib/valuing";
import { BROWSER_PUSH } from "../lib/waking";
import type { Values } from "../lib/values";
import type { Work } from "../lib/work";
import type { Waker } from "./waking.svelte";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

/** The settings read with browser waking holding `value`. */
const waking = (value: string): Values => ({
  ...values,
  settings: [
    ...values.settings,
    {
      name: BROWSER_PUSH,
      readers: [],
      whose: { of: "core" },
      default: "off",
      value,
    },
  ],
});

/** The name the reading of switching browser waking on gave itself. */
const offer = "settings-set:7a2b";

/** A record of what switching browser waking on would come to. */
const switchRead: Work = {
  id: "91",
  doing: "settings-set",
  scoped: false,
  given: { values: { [BROWSER_PUSH]: "on" }, dry_run: true },
  at: "done",
  job: undefined,
  came: {
    kind: "settings",
    report: {
      ...waking("off"),
      rehearsed: true,
      change: {
        agreement: offer,
        applied: false,
        settings: [
          {
            setting: BROWSER_PUSH,
            was: "off",
            value: "on",
            default: { of: "core", value: "off" },
            consequence: vendorNote,
          },
        ],
        regenerates: [],
        restarts: [],
        starts: [],
        proved: [],
        stopped: [],
        unstopped: [],
        waiting: [],
      },
    },
  },
};

/** The settings screen, with the settings read as `read` and waking handed `waker`. */
function drawn(
  read: Values | undefined,
  over: { valuer?: Valuer | undefined; waker?: Partial<Waker> } = {
    valuer,
  },
): void {
  render(Settings, {
    quality: undefined,
    freshness: answered,
    values: read === undefined ? undefined : { ok: true, value: read },
    valuer: over.valuer,
    keyer: { ...keyer, waker: { ...keyer.waker, ...over.waker } },
  });
}

const panel = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_waking() });

const button = (label: string): HTMLElement =>
  within(panel()).getByRole("button", { name: label });

describe("browser waking, on the settings screen", () => {
  it("waits for the settings read", () => {
    drawn(undefined);
    expect(within(panel()).getByText(m.waiting_answer())).toBeInTheDocument();
  });

  it("says why the settings could not be read, and offers nothing", () => {
    render(Settings, {
      quality: undefined,
      freshness: answered,
      values: {
        ok: false,
        problem: {
          kind: "refused",
          message: "The settings could not be read.",
        },
      },
      valuer,
      keyer,
    });
    expect(
      within(panel()).getByText("The settings could not be read."),
    ).toBeVisible();
    expect(within(panel()).queryAllByRole("button")).toHaveLength(0);
  });

  it("says that the vendor's push service carries every wake before anything is switched", () => {
    drawn(waking("off"));
    expect(within(panel()).getByText(m.waking_prose())).toBeVisible();
    expect(within(panel()).getByText(m.waking_off())).toBeVisible();
  });

  it("reads switching it on first, writing nothing", async () => {
    const onask = vi.fn();
    drawn(waking("off"), { valuer: { ...valuer, onask } });
    await userEvent.click(button(m.action_waking_on()));
    expect(onask).toHaveBeenCalledWith({
      doing: "settings-set",
      values: { [BROWSER_PUSH]: "on" },
    });
  });

  it("reads switching it off the same way while it is on", async () => {
    const onask = vi.fn();
    drawn(waking("on"), { valuer: { ...valuer, onask } });
    expect(within(panel()).getByText(m.waking_on())).toBeVisible();
    await userEvent.click(button(m.action_waking_off()));
    expect(onask).toHaveBeenCalledWith({
      doing: "settings-set",
      values: { [BROWSER_PUSH]: "off" },
    });
  });

  it("draws lemonfiber's note above the yes, and the yes carries the reading's name", async () => {
    const onask = vi.fn();
    drawn(waking("off"), { valuer: { ...valuer, work: [switchRead], onask } });
    const reading = within(panel()).getByRole("region", {
      name: m.waking_offer_title(),
    });
    expect(
      within(reading).getByText(vendorNote, { exact: false }),
    ).toBeVisible();
    await userEvent.click(button(m.action_waking_yes()));
    expect(onask).toHaveBeenCalledWith({
      doing: "settings-set",
      values: { [BROWSER_PUSH]: "on" },
      offer,
    });
  });

  it("draws no yes for a reading about another setting, or a clearing", () => {
    for (const work of [
      { ...switchRead, given: { values: { other: "1" } } },
      clearRead,
    ]) {
      const { unmount } = render(Settings, {
        quality: undefined,
        freshness: answered,
        values: { ok: true, value: waking("off") },
        valuer: { ...valuer, work: [work] },
        keyer,
      });
      expect(
        within(panel()).queryByRole("region", {
          name: m.waking_offer_title(),
        }),
      ).toBeNull();
      unmount();
    }
  });

  it("offers no switch where this page may not change the settings", () => {
    drawn(waking("off"), {});
    expect(within(panel()).queryAllByRole("button")).toHaveLength(0);
  });

  it("offers this browser nothing while waking is off", () => {
    drawn(waking("off"));
    expect(
      within(panel()).queryByRole("region", {
        name: m.waking_browser_title(),
      }),
    ).toBeNull();
  });

  it("wakes this browser under the name typed while waking is on", async () => {
    const onwake = vi.fn();
    drawn(waking("on"), { valuer, waker: { onwake } });
    const wake = button(m.action_waking_wake());
    expect(wake).toHaveAttribute("aria-disabled", "true");
    await userEvent.type(
      within(panel()).getByLabelText(m.waking_name()),
      " laptop ",
    );
    await userEvent.click(wake);
    expect(onwake).toHaveBeenCalledWith("laptop");
  });

  it("says what waking this browser came to", () => {
    drawn(waking("on"), { valuer, waker: { said: "This browser is woken." } });
    const status = within(panel()).getByRole("status", {
      name: m.waking_asked(),
    });
    expect(within(status).getByText("This browser is woken.")).toBeVisible();
  });

  it("says where this browser offers no way to wake it", () => {
    drawn(waking("on"), { valuer, waker: { wakeable: false } });
    expect(within(panel()).getByText(m.waking_unwakeable())).toBeVisible();
    expect(within(panel()).queryByLabelText(m.waking_name())).toBeNull();
  });
});
