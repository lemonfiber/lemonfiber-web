import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { Reading } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import Storage from "./Storage.svelte";
import {
  applied,
  appliedRecord,
  awaiting,
  busy,
  changed,
  cleaner,
  drawn,
  drewNothing,
  held,
  nothing,
  unconfigured,
} from "./cleanups";
import {
  candidateLine,
  planLine,
  titleLine,
  wordOfState,
  type Cleanup,
} from "../lib/cleaned";
import type { Cleaner } from "../lib/cleaning";
import { bytes } from "../lib/figures";
import type { Freshness } from "../lib/freshness";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

/**
 * The disk screen, with where cleanup stands. A reading of null is one that
 * has not answered yet.
 */
function cleaning(
  over: Partial<Cleaner> = {},
  cleanup: Reading<Cleanup> | null = { ok: true, value: awaiting },
): void {
  render(Storage, {
    disk: undefined,
    live: { kind: "never" },
    diagnosis: undefined,
    read: answered,
    cleaning: {
      cleaner: { ...cleaner, ...over },
      cleanup: cleanup ?? undefined,
    },
  });
}

const panel = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_cleanup() });

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.cleanup_asked() });

const yes = m.action_cleanup_apply({ size: bytes(drawn.reclaims) });

describe("library cleanup, on the disk screen", () => {
  it("is not drawn where nothing answers it", () => {
    render(Storage, {
      disk: undefined,
      live: { kind: "never" },
      diagnosis: undefined,
      read: answered,
    });
    expect(
      screen.queryByRole("region", { name: m.panel_cleanup() }),
    ).toBeNull();
  });

  it("holds a place while nothing has answered", () => {
    cleaning({}, null);
    expect(within(panel()).getByText(m.waiting_answer())).toBeInTheDocument();
  });

  it("says why cleanup could not be read", () => {
    cleaning({}, { ok: false, problem: { kind: "refused", message: "No." } });
    expect(within(panel()).getByText("No.")).toBeVisible();
  });

  it("says where it stands, what it is proved against and the idle days", () => {
    cleaning();
    const standing = within(panel()).getByRole("list", {
      name: m.cleanup_standing(),
    });
    expect(
      within(standing).getByText(wordOfState("awaiting-confirmation")),
    ).toBeVisible();
    expect(
      within(standing).getByText(m.cleanup_idle_days({ days: "90" })),
    ).toBeVisible();
  });

  it("names every title and every file the plan removes, with why each was chosen", () => {
    cleaning();
    expect(within(panel()).getByText(planLine(drawn))).toBeVisible();
    const planned = within(panel()).getByRole("list", {
      name: m.cleanup_planned(),
    });
    for (const title of drawn.titles) {
      expect(within(planned).getByText(titleLine(title))).toBeVisible();
      for (const candidate of title.candidates) {
        expect(
          within(planned).getByText(candidateLine(candidate)),
        ).toBeVisible();
      }
    }
  });

  it("says that nothing matches, and offers no yes", () => {
    cleaning({}, { ok: true, value: nothing });
    expect(
      within(panel()).getByText(m.cleanup_nothing_matches()),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /^remove /i })).toBeNull();
  });

  it("offers no yes while cleanup is held, and says so", () => {
    cleaning({}, { ok: true, value: held });
    expect(within(panel()).getByText(m.cleanup_not_offered())).toBeVisible();
    expect(screen.queryByRole("button", { name: yes })).toBeNull();
  });

  it("offers nothing to ask where cleanup does not run", () => {
    cleaning({}, { ok: true, value: unconfigured });
    expect(
      within(panel()).getByText(wordOfState("unconfigured")),
    ).toBeVisible();
    expect(within(panel()).queryAllByRole("button")).toHaveLength(0);
  });

  it("says why the last plan asked for was refused, beside the plan as it now stands", () => {
    cleaning({}, { ok: true, value: changed });
    expect(
      within(panel()).getByText(
        m.cleanup_refused({ why: changed.refused ?? "" }),
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("button", {
        name: m.action_cleanup_apply({
          size: bytes(changed.plan?.reclaims ?? Number.NaN),
        }),
      }),
    ).toBeVisible();
  });

  it("says what the last apply came to, file by file", () => {
    cleaning({}, { ok: true, value: applied });
    const last = within(panel()).getByRole("list", {
      name: m.cleanup_last_applied(),
    });
    expect(
      within(last).getByText(
        m.cleanup_file_kept({
          path: "/media/tv/The Long Way Round/S01E01.mkv",
          why: busy,
        }),
      ),
    ).toBeVisible();
  });
});

describe("drawing, proving and applying a plan", () => {
  it("says yes under the plan read, carrying its id, and puts the reader on what it came to", async () => {
    const onask = vi.fn();
    cleaning({ onask });
    expect(within(panel()).getByText(m.cleanup_offer())).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: yes }));

    expect(onask).toHaveBeenCalledWith({
      doing: "cleanup-apply",
      plan: drawn.id,
    });
    expect(asked()).toHaveFocus();
  });

  it("carries the id of the plan now shown, once a changed plan is read", async () => {
    const onask = vi.fn();
    cleaning({ onask }, { ok: true, value: changed });

    await userEvent.click(screen.getByRole("button", { name: /^remove /i }));

    expect(onask).toHaveBeenCalledWith({
      doing: "cleanup-apply",
      plan: changed.plan?.id,
    });
  });

  it("draws a plan and proves cleanup on asking", async () => {
    const onask = vi.fn();
    cleaning({ onask });

    await userEvent.click(
      screen.getByRole("button", { name: m.action_cleanup_plan() }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: m.action_cleanup_prove() }),
    );

    expect(onask).toHaveBeenNthCalledWith(1, { doing: "cleanup-plan" });
    expect(onask).toHaveBeenNthCalledWith(2, { doing: "cleanup-prove" });
  });

  it("is silenced while a request is in flight", () => {
    cleaning({ busy: true });
    for (const name of [
      yes,
      m.action_cleanup_plan(),
      m.action_cleanup_prove(),
    ]) {
      expect(screen.getByRole("button", { name })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    }
  });

  it("keeps a record of each request and what it came to", async () => {
    const ondrop = vi.fn();
    cleaning({ work: [appliedRecord, drewNothing], ondrop });

    expect(
      within(asked()).getByText(m.doing_cleanup_apply_title()),
    ).toBeVisible();
    expect(
      within(asked()).getByText(m.cleanup_nothing_matches()),
    ).toBeVisible();
    const hiding = screen.getAllByRole("button", {
      name: m.action_hide_record(),
    });
    expect(hiding).toHaveLength(2);
    await userEvent.click(hiding.at(0) ?? panel());

    expect(ondrop).toHaveBeenCalledWith(appliedRecord.id);
    expect(asked()).toHaveFocus();
  });

  it("presses to nothing where nothing answers the control", async () => {
    cleaning();
    await userEvent.click(
      screen.getByRole("button", { name: m.action_cleanup_plan() }),
    );
    expect(
      within(asked()).queryByText(m.doing_cleanup_plan_title()),
    ).toBeNull();
  });
});
