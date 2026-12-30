import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Settings from "./Settings.svelte";
import { movedRecord, plan, planRecord, updater } from "./lined";
import { rendering } from "./installs";
import type { Freshness } from "../lib/freshness";
import { stepLine } from "../lib/updated";
import type { Updater } from "../lib/updating";
import { wholeStack, type Stopping } from "../lib/inflight";
import { coming, expanse, nothingComing, unreachable } from "../api/inflights";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

/** The settings screen, with the stack updated from it. */
function updating(over: Partial<Updater> = {}): void {
  render(Settings, {
    quality: undefined,
    freshness: answered,
    updater: { ...updater, ...over },
  });
}

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.updates_asked() });

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

describe("updating the stack from the settings screen", () => {
  it("is not drawn where nothing answers it", () => {
    render(Settings, { quality: undefined, freshness: answered });
    expect(
      screen.queryByRole("region", { name: m.panel_updates() }),
    ).toBeNull();
  });

  it("reads what updating would change first, and moves nothing", async () => {
    const onask = vi.fn();
    updating({ onask });

    await press(m.action_update_plan());

    expect(onask).toHaveBeenCalledWith({ doing: "update" });
    expect(asked()).toHaveFocus();
  });

  it("lists every step before the yes", () => {
    updating({ work: [planRecord] });
    const shown = within(asked()).getByRole("region", {
      name: m.update_plan_title(),
    });
    for (const step of plan.changes) {
      expect(within(shown).getByText(stepLine(step))).toBeVisible();
    }
  });

  it("says what stops, and for what, above the steps", () => {
    updating({ work: [planRecord] });
    const shown = within(asked()).getByRole("region", {
      name: m.update_plan_title(),
    });
    expect(
      within(shown).getByText(
        m.update_stops_backup({ services: "caddy, sonarr" }),
      ),
    ).toBeVisible();
    expect(
      within(shown).getByText(m.update_stops_proxy({ service: "caddy" })),
    ).toBeVisible();
  });

  // The yes is the same request, confirmed, and it carries whether what is
  // still coming down is let finish first or interrupted.
  it("says nothing of stopping where the stack names nothing it stops", () => {
    updating({
      work: [
        {
          ...planRecord,
          at: "done",
          job: undefined,
          came: {
            kind: "update",
            report: { ...plan, interrupts: [], proxy: null },
          },
        },
      ],
    });
    expect(
      screen.queryByRole("heading", { name: m.update_stops_heading() }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: m.action_update_yes() }),
    ).toBeVisible();
  });

  it("moves on a yes under what was read, letting downloads finish where asked", async () => {
    const onask = vi.fn();
    updating({ work: [planRecord], onask, inflight: () => coming });

    expect(
      screen.getByRole("progressbar", { name: expanse.name }),
    ).toBeInTheDocument();
    await press(m.inflight_finish());
    expect(onask).toHaveBeenLastCalledWith({
      doing: "update",
      confirm: true,
      wait: true,
      offer: plan.offer,
      approved: [],
    });
    await press(m.action_update_yes());
    expect(onask).toHaveBeenLastCalledWith({
      doing: "update",
      confirm: true,
      wait: false,
      interrupt: true,
      offer: plan.offer,
      approved: [],
    });
  });

  it("holds the yes until what is still downloading has been checked", () => {
    updating({ work: [planRecord], inflight: () => undefined });
    expect(screen.getByText(m.inflight_checking())).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: m.action_update_yes() }),
    ).toBeNull();
  });

  it("offers both choices where the stack could not say what is downloading, and going ahead agrees to interrupt it", async () => {
    const onask = vi.fn();
    updating({ work: [planRecord], onask, inflight: () => unreachable });

    expect(screen.getByText(m.inflight_unknown_choose())).toBeVisible();
    await press(m.inflight_finish());
    expect(onask).toHaveBeenLastCalledWith(
      expect.objectContaining({ wait: true }),
    );
    await press(m.action_update_yes());
    expect(onask).toHaveBeenLastCalledWith(
      expect.objectContaining({ wait: false, interrupt: true }),
    );
  });

  it("adds nothing about downloads where the stack names none", () => {
    updating({ work: [planRecord] });
    expect(
      screen.queryByRole("button", { name: m.inflight_finish() }),
    ).toBeNull();
    expect(
      screen.queryByRole("heading", { name: m.inflight_heading() }),
    ).toBeNull();
  });

  it("puts the plan away when it is left as it is", async () => {
    const ondrop = vi.fn();
    updating({ work: [planRecord], ondrop });

    await press(m.action_leave_as_is());

    expect(ondrop).toHaveBeenCalledWith(planRecord.id);
  });

  it("keeps a record of what the update came to, and no plan once taken", async () => {
    const ondrop = vi.fn();
    updating({ work: [movedRecord], ondrop });

    expect(
      screen.queryByRole("region", { name: m.update_plan_title() }),
    ).toBeNull();
    await press(m.action_hide_record());

    expect(ondrop).toHaveBeenCalledWith(movedRecord.id);
  });

  it("offers moving each service alone, beside its step", async () => {
    const onask = vi.fn();
    updating({ work: [planRecord], onask });
    const [first] = plan.changes;

    await press(m.action_update_one({ service: first?.service ?? "" }));

    expect(onask).toHaveBeenCalledWith({
      doing: "update",
      service: first?.service,
    });
    expect(asked()).toHaveFocus();
  });

  it("reads one service's plan for what the whole stack stopping interrupts, says it stops, and moves it on a yes naming it", async () => {
    const onask = vi.fn();
    const one = plan.changes.slice(0, 1);
    const service = one[0]?.service ?? "";
    const read: Stopping[] = [];
    updating({
      work: [
        {
          id: "76",
          doing: "update",
          scoped: false,
          given: { service },
          at: "done",
          job: undefined,
          came: { kind: "update", report: { ...plan, changes: one } },
        },
      ],
      onask,
      inflight: (stopping) => {
        read.push(stopping);
        return { ok: true, value: nothingComing };
      },
    });

    const shown = within(asked()).getByRole("region", {
      name: m.update_one_title({ service }),
    });
    expect(read).toContainEqual(wholeStack);
    expect(within(shown).getByText(m.update_plan_prose())).toBeVisible();
    expect(
      within(shown).queryByRole("button", {
        name: m.action_update_one({ service }),
      }),
    ).toBeNull();
    await press(m.action_update_yes());
    expect(onask).toHaveBeenLastCalledWith({
      doing: "update",
      confirm: true,
      wait: false,
      offer: plan.offer,
      approved: [],
      service,
    });
  });

  it("heads the record of a service moved alone with its name", () => {
    updating({ work: [{ ...movedRecord, given: { service: "sonarr" } }] });
    expect(
      within(asked()).getByText(
        m.doing_update_one_title({ service: "sonarr" }),
      ),
    ).toBeVisible();
  });

  it("is silenced while a request is in flight", () => {
    updating({ busy: true });
    expect(
      screen.getByRole("button", { name: m.action_update_plan() }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("presses to nothing where nothing answers the controls", async () => {
    updating({
      work: [{ ...planRecord, id: "75", at: "under-way", job: "5c63" }],
    });
    await press(m.action_hide_record());
    await press(m.action_update_plan());
    expect(within(asked()).getByText(m.doing_update_title())).toBeVisible();
  });
});

describe("a plan that moves a part into a plugin of this build", () => {
  const moving = {
    ...planRecord,
    came: {
      kind: "update" as const,
      report: {
        ...plan,
        moves: [
          {
            plugin: "plex",
            service: "plex",
            taking: [rendering],
            approvals: ["render@plex"],
          },
        ],
      },
    },
  };

  it("says beside a move what else it asks its reader to know, and lists no step where there is none", () => {
    updating({
      work: [
        {
          ...moving,
          at: "done",
          job: "5c63",
          came: {
            kind: "update",
            report: {
              ...plan,
              changes: [],
              moves: [
                { plugin: "plex", service: "plex", shipped_in: "0.20.0" },
              ],
            },
          },
        },
      ],
    });
    expect(
      screen.getByText(m.offline_shipped({ release: "0.20.0" })),
    ).toBeVisible();
    for (const step of plan.changes) {
      expect(screen.queryByText(stepLine(step))).toBeNull();
    }
  });

  it("names each move, and its yes waits for every approval and carries them", async () => {
    const onask = vi.fn();
    updating({ work: [moving], onask });

    expect(
      screen.getByText(m.offline_move({ plugin: "plex", service: "plex" })),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: m.action_update_yes() }),
    ).toHaveAttribute("aria-disabled", "true");

    await press(m.plug_approve({ approval: "render@plex" }));
    await press(m.action_update_yes());
    expect(onask).toHaveBeenLastCalledWith({
      doing: "update",
      confirm: true,
      wait: false,
      offer: plan.offer,
      approved: ["render@plex"],
    });
  });
});
