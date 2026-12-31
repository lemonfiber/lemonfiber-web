import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { Reading } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import Settings from "./Settings.svelte";
import {
  changedCheaply,
  configurer,
  everySetting,
  stagedChange,
} from "./configured";
import { inForce } from "./tuned";
import { countries, domain, values, vpnType } from "../api/values";
import { coming, expanse, unreachable } from "../api/inflights";
import type { Configured } from "../lib/configured";
import type { Configurer } from "../lib/configuring";
import type { Freshness } from "../lib/freshness";
import type { Work } from "../lib/work";
import { tellingIn } from "./telling";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 6 };

/** The settings screen, with what can be asked about every setting. */
function configuring(
  over: Partial<Configurer> = {},
  settings: Reading<Configured> = { ok: true, value: everySetting },
): void {
  render(Settings, {
    quality: { ok: true, value: inForce },
    settings,
    freshness: answered,
    configurer: { ...configurer, ...over },
  });
}

const panel = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_config() });

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.config_asked() });

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

describe("every setting", () => {
  it("lists each by name, with its value and where it came from", () => {
    configuring();
    const list = within(panel()).getByRole("list", {
      name: m.config_settings(),
    });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(within(list).getByText("/srv/media")).toBeInTheDocument();
    expect(
      within(list).getByText(m.config_origin_bundled()),
    ).toBeInTheDocument();
  });

  it("says beside each what the settings read says it is for, by its name or the key it is held under, as text alone", () => {
    const held = { origin: { origin: "operator" }, secret: false } as const;
    const said = "Where <b>it</b> answers, as www.example.com says.";
    render(Settings, {
      quality: undefined,
      freshness: answered,
      settings: {
        ok: true,
        value: {
          ...everySetting,
          settings: [
            { ...held, key: vpnType.name, value: "wireguard" },
            { ...held, key: "HOUSE_DOMAIN", value: "media.example.org" },
            { ...held, key: countries.name, value: "Belgium" },
            { ...held, key: "port_forwarding", value: "on" },
          ],
        },
      },
      values: {
        ok: true,
        value: {
          ...values,
          settings: [
            vpnType,
            { ...domain, environment: "HOUSE_DOMAIN", description: said },
            countries,
          ],
        },
      },
    });
    const [tunnel, house, exits, forwarding] = within(
      within(panel()).getByRole("list", { name: m.config_settings() }),
    ).getAllByRole("listitem");
    expect(
      within(tunnel ?? panel()).getByText(vpnType.description ?? ""),
    ).toBeVisible();
    expect(within(house ?? panel()).getByText(said)).toBeVisible();
    expect(house?.querySelector("b, a")).toBeNull();
    for (const [row, value] of [
      [exits, "Belgium"],
      [forwarding, "on"],
    ] as const) {
      expect(row?.querySelectorAll("p")).toHaveLength(3);
      expect(row).toHaveTextContent(value);
    }
  });

  it("draws the settings alone where nothing answers", () => {
    render(Settings, {
      quality: undefined,
      settings: { ok: true, value: everySetting },
      freshness: answered,
    });
    expect(
      screen.queryByRole("button", {
        name: m.action_config_edit({ key: "data_location" }),
      }),
    ).toBeNull();
  });

  it("says why they could not be read, and waits for an answer not come", () => {
    configuring(
      {},
      {
        ok: false,
        problem: {
          kind: "unreachable",
          message: "lemonfiber is not answering.",
        },
      },
    );
    expect(
      within(panel()).getByText("lemonfiber is not answering."),
    ).toBeInTheDocument();
  });

  it("waits for an answer that has not come", () => {
    render(Settings, { quality: undefined, freshness: answered });
    expect(within(panel()).getByText(m.waiting_answer())).toBeInTheDocument();
  });
});

describe("changing a setting", () => {
  it("starts from the value in force, and asks with the value typed", async () => {
    const onask = vi.fn();
    configuring({ onask });

    await press(m.action_config_edit({ key: "data_location" }));
    const box = screen.getByLabelText(
      m.config_new_value({ key: "data_location" }),
    );
    expect(box).toHaveValue("/srv/media");
    await userEvent.clear(box);
    await userEvent.type(box, "/mnt/media");
    await press(m.action_config_change());

    expect(onask).toHaveBeenCalledWith({
      doing: "config-set",
      key: "data_location",
      value: "/mnt/media",
    });
    expect(asked()).toHaveFocus();
  });

  // A withheld value is not put in the box, and the box hides what is typed.
  it("puts nothing withheld in the box, and hides what is typed", async () => {
    configuring();

    await press(m.action_config_edit({ key: "usenet_password" }));

    const box = screen.getByLabelText(
      m.config_new_value({ key: "usenet_password" }),
    );
    expect(box).toHaveValue("");
    expect(box).toHaveAttribute("type", "password");
  });

  it("puts the box away when it is left as it is", async () => {
    const onask = vi.fn();
    configuring({ onask });

    await press(m.action_config_edit({ key: "port_forwarding" }));
    await press(m.action_leave_as_is());

    expect(
      screen.queryByLabelText(m.config_new_value({ key: "port_forwarding" })),
    ).toBeNull();
    expect(onask).not.toHaveBeenCalled();
  });

  it("is silenced while a request is in flight", () => {
    configuring({ busy: true });
    expect(
      screen.getByRole("button", {
        name: m.action_config_edit({ key: "data_location" }),
      }),
    ).toHaveAttribute("aria-disabled", "true");
  });
});

describe("a change that costs something", () => {
  it("shows the review, and the yes is the same change confirmed", async () => {
    const onask = vi.fn();
    configuring({ work: [stagedChange], onask });

    expect(
      within(asked()).getByRole("heading", {
        name: m.config_review_title({ key: "data_location" }),
      }),
    ).toBeInTheDocument();
    expect(
      within(asked()).getByText(
        "Moving the library takes as long as copying it.",
      ),
    ).toBeInTheDocument();

    await press(m.action_config_yes({ key: "data_location" }));

    expect(onask).toHaveBeenCalledWith({
      doing: "config-set",
      key: "data_location",
      value: "/mnt/media",
      confirm: true,
      wait: false,
    });
    expect(asked()).toHaveFocus();
  });

  // What is still coming down is interrupted by the change unless it is let
  // finish, and the yes carries which.
  it("names what is still downloading, and lets it finish first or goes ahead now", async () => {
    const onask = vi.fn();
    configuring({ work: [stagedChange], onask, inflight: () => coming });

    expect(
      within(asked()).getByRole("heading", { name: m.inflight_heading() }),
    ).toBeInTheDocument();
    expect(
      within(asked()).getByRole("progressbar", { name: expanse.name }),
    ).toBeInTheDocument();
    await press(m.inflight_finish());
    expect(onask).toHaveBeenLastCalledWith(
      expect.objectContaining({ confirm: true, wait: true }),
    );
    await press(m.action_config_yes({ key: "data_location" }));
    expect(onask).toHaveBeenLastCalledWith(
      expect.objectContaining({ confirm: true, wait: false }),
    );
  });

  it("holds the yes while what is still downloading is being checked", () => {
    configuring({ work: [stagedChange], inflight: () => undefined });
    expect(
      within(asked()).getByText(m.inflight_checking()),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: m.action_config_yes({ key: "data_location" }),
      }),
    ).toBeNull();
  });

  it("still offers both choices where what is downloading could not be found out", () => {
    configuring({ work: [stagedChange], inflight: () => unreachable });
    expect(
      within(asked()).getByText(m.inflight_unknown_choose()),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: m.inflight_finish() }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: m.action_config_yes({ key: "data_location" }),
      }),
    ).toBeInTheDocument();
  });

  it("offers no waiting under a review where nothing is coming down", () => {
    const quiet: Work = {
      ...stagedChange,
      id: "43",
      at: "done",
      job: undefined,
      came: {
        kind: "config",
        report: {
          ...everySetting,
          review: {
            change: { cost: "consequential", key: "data_location", to: "/x" },
            stance: "pending",
          },
        },
      },
    };
    configuring({ work: [quiet] });
    expect(
      within(asked()).getByRole("heading", {
        name: m.config_review_title({ key: "data_location" }),
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: m.inflight_finish() }),
    ).toBeNull();
  });

  it("offers no waiting where nothing is coming down", () => {
    configuring({ work: [changedCheaply] });
    expect(
      screen.queryByRole("button", { name: m.inflight_finish() }),
    ).toBeNull();
    expect(
      within(asked()).getByText(
        m.came_config_applied({
          key: "port_forwarding",
          from: "on",
          to: "off",
        }),
      ),
    ).toBeInTheDocument();
  });

  it("puts the review away when it is left, and a record when asked", async () => {
    const ondrop = vi.fn();
    configuring({ work: [stagedChange], ondrop });

    await press(m.action_leave_as_is());
    expect(ondrop).toHaveBeenCalledWith(stagedChange.id);
    await press(m.action_hide_record());
    expect(ondrop).toHaveBeenCalledTimes(2);
  });

  it("stands still where nothing answers what is pressed", async () => {
    configuring();
    await press(m.action_config_edit({ key: "data_location" }));
    await press(m.action_config_change());
    expect(within(asked()).queryByRole("heading")).toBeNull();
  });
});

describe("a change that waits for its turn", () => {
  it("says so beside its record while it runs", () => {
    const work: Work = {
      id: "4",
      doing: "config-set",
      scoped: false,
      given: { key: "SONARR_API_KEY", confirm: true },
      at: "under-way",
      job: "7d2a",
    };
    const line = "Waiting: a backup holds the stack.";
    render(Settings, {
      props: {
        quality: { ok: true, value: inForce },
        settings: { ok: true, value: everySetting },
        freshness: answered,
        configurer: { ...configurer, work: [work] },
      },
      context: tellingIn((job) => (job === "7d2a" ? [line] : [])),
    });
    expect(
      within(asked()).getByRole("list", { name: m.telling_heading() }),
    ).toHaveTextContent(line);
  });
});
