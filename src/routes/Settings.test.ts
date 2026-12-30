import { cleanup, render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { Reading } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import Settings from "./Settings.svelte";
import { heldBack } from "../api/qualities";
import {
  costed,
  inForce,
  putQualityBack,
  readCost,
  recyclarr,
  tuner,
  readChoice,
  readHeld,
  readReapply,
} from "./tuned";
import type { Freshness } from "../lib/freshness";
import type { Tuned } from "../lib/tuned";
import type { Tuner } from "../lib/tuning";
import type { Work } from "../lib/work";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 6 };

/** The settings screen, with what can be asked about the quality. */
function tuning(
  over: Partial<Tuner> = {},
  quality: Reading<Tuned> = { ok: true, value: inForce },
): void {
  render(Settings, {
    quality,
    freshness: answered,
    tuner: { ...tuner, ...over },
  });
}

const panel = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_quality() });

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.quality_asked() });

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

describe("the quality in force", () => {
  it("sets out each choice in the stack's own terms", () => {
    tuning();
    const list = within(panel()).getByRole("list", {
      name: m.quality_choices(),
    });
    expect(
      within(list).getByText(
        m.quality_choice({ scope: "everything", preset: "balanced" }),
      ),
    ).toBeInTheDocument();
    expect(
      within(list).getByText("Good-looking video that does not fill the disk."),
    ).toBeInTheDocument();
    expect(
      within(list).getByText(m.quality_music({ format: "lossless" })),
    ).toBeInTheDocument();
  });

  // Where this machine would have to transcode a choice in software, the row
  // says so, and it says so of no other.
  it("warns of a choice this machine would have to transcode", () => {
    tuning();
    expect(
      within(panel()).getAllByText(m.quality_transcodes_here()),
    ).toHaveLength(1);
  });

  it("says the config was edited by hand, and offers the recorded preset back", () => {
    tuning();
    expect(
      within(panel()).getByText(m.quality_customised()),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: m.action_reapply() }),
    ).toBeInTheDocument();
  });

  it("offers nothing to put back over a config nobody edited", () => {
    tuning(
      {},
      { ok: true, value: { ...inForce, customised: false, music: null } },
    );
    expect(screen.queryByText(m.quality_customised())).toBeNull();
    expect(
      screen.queryByRole("button", { name: m.action_reapply() }),
    ).toBeNull();
  });

  it("says why it could not be read, in lemonfiber's words", () => {
    tuning(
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

  it("waits for an answer that has not come, and draws the choice alone where nothing answers", () => {
    render(Settings, { quality: undefined, freshness: answered });
    expect(within(panel()).getByText(m.waiting_answer())).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: m.action_upgrade_cost() }),
    ).toBeNull();
  });
});

describe("putting the recorded quality back", () => {
  it("reads what it would replace when pressed", async () => {
    const onask = vi.fn();
    tuning({ onask });

    await press(m.action_reapply());

    expect(onask).toHaveBeenCalledWith({
      doing: "quality-reapply",
      rehearse: true,
    });
  });

  it("puts it back on a yes under what was read, or puts the reading away", async () => {
    const onask = vi.fn();
    const ondrop = vi.fn();
    tuning({ work: [readReapply], onask, ondrop });

    expect(within(asked()).getByText(m.quality_reapply_prose())).toBeVisible();
    await press(m.action_reapply_yes());
    expect(onask).toHaveBeenCalledWith({ doing: "quality-reapply" });
    await press(m.action_leave_as_is());
    expect(ondrop).toHaveBeenCalledWith(readReapply.id);
    expect(asked()).toHaveFocus();
  });

  it("silences every control while something is asked", () => {
    tuning({ busy: true, work: [readReapply] });
    expect(
      screen.getByRole("button", { name: m.action_upgrade_cost() }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByRole("button", { name: m.action_reapply_yes() }),
    ).toHaveAttribute("aria-disabled", "true");
  });
  it("lists the file and the lines it replaced under its record", () => {
    tuning({ work: [putQualityBack] });
    const lines = within(asked()).getByRole("list", { name: m.came_heading() });
    expect(
      within(lines).getByText(m.came_quality_overwritten({ path: recyclarr })),
    ).toBeInTheDocument();
  });

  it("puts a record away when asked", async () => {
    const ondrop = vi.fn();
    tuning({ work: [putQualityBack], ondrop });

    await press(m.action_hide_record());

    expect(ondrop).toHaveBeenCalledWith(putQualityBack.id);
  });
});

describe("fetching the library again", () => {
  // A story draws the panel from a tuner whose controls answer nothing, and
  // pressing one there must leave the screen as it was.
  it("stands still where nothing answers what is pressed", async () => {
    tuning();

    await press(m.action_upgrade_cost());

    expect(screen.queryByText(m.quality_cost_title())).toBeNull();
  });

  it("asks what it would cost first", async () => {
    const onask = vi.fn();
    tuning({ onask });

    await press(m.action_upgrade_cost());

    expect(onask).toHaveBeenCalledWith({ doing: "quality-upgrade" });
  });

  it("shows the cost, and the yes under it is the same request confirmed", async () => {
    const onask = vi.fn();
    tuning({ work: [readCost], onask });
    expect(costed.media[0]?.preset).toBe("balanced");

    expect(
      within(asked()).getByRole("heading", { name: m.quality_cost_title() }),
    ).toBeInTheDocument();
    expect(
      within(asked()).getByText(
        m.came_upgrade_cost({
          kind: "tv",
          preset: "balanced",
          size: "1.5 TiB",
        }),
      ),
    ).toBeInTheDocument();

    await press(m.action_upgrade_yes());

    expect(onask).toHaveBeenCalledWith({
      doing: "quality-upgrade",
      confirm: true,
    });
    expect(asked()).toHaveFocus();
  });

  it("puts the cost away when it is left as it is", async () => {
    const ondrop = vi.fn();
    tuning({ work: [readCost], ondrop });

    await press(m.action_leave_as_is());

    expect(ondrop).toHaveBeenCalledWith(readCost.id);
  });

  it("is silenced while a request is in flight", () => {
    tuning({ busy: true });
    expect(
      screen.getByRole("button", { name: m.action_upgrade_cost() }),
    ).toHaveAttribute("aria-disabled", "true");
  });
});

describe("choosing a quality", () => {
  it("offers what the reading offers, and reads the choice made", async () => {
    const onask = vi.fn();
    tuning({ onask });

    await press(m.action_quality_choose());
    const chooser = screen.getByRole("group", { name: m.quality_chooser() });
    expect(
      within(chooser)
        .getAllByRole("radio")
        .map((one) => one.textContent.trim()),
    ).toStrictEqual([
      m.quality_for_everything(),
      ...inForce.offered.media_types,
      ...inForce.offered.presets,
    ]);
    await userEvent.click(
      within(chooser).getByRole("radio", { name: "maximum" }),
    );
    await press(m.action_quality_read());

    expect(onask).toHaveBeenCalledWith({
      doing: "quality-set",
      rehearse: true,
      preset: "maximum",
      media_type: undefined,
    });
    expect(
      screen.queryByRole("group", { name: m.quality_chooser() }),
    ).toBeNull();
  });

  it("is put away again when pressed twice, and not offered before the reading answers", async () => {
    tuning();
    await press(m.action_quality_choose());
    await press(m.action_quality_choose());
    expect(
      screen.queryByRole("group", { name: m.quality_chooser() }),
    ).toBeNull();
  });

  it("uses a choice read on a yes, or anyway where the stack held it", async () => {
    const onask = vi.fn();
    tuning({ work: [readChoice], onask });
    expect(within(asked()).getByText(m.quality_choice_prose())).toBeVisible();
    await press(m.action_quality_use());
    expect(onask).toHaveBeenCalledWith({
      doing: "quality-set",
      preset: "maximum",
      media_type: "movies",
      confirm: false,
    });
  });

  it("says a held choice needs transcoding here, and puts it away when asked", async () => {
    const onask = vi.fn();
    const ondrop = vi.fn();
    tuning({ work: [readHeld], onask, ondrop });
    expect(within(asked()).getByText(m.quality_choice_held())).toBeVisible();
    await press(m.action_quality_anyway());
    expect(onask).toHaveBeenCalledWith(
      expect.objectContaining({ confirm: true }),
    );
    await press(m.action_leave_as_is());
    expect(ondrop).toHaveBeenCalledWith(readHeld.id);
  });

  /** A choice asked for without reading it first, which the stack held. */
  const heldAsked: Work = {
    id: "33",
    doing: "quality-set",
    scoped: false,
    given: { preset: "maximum", media_type: "movies", confirm: false },
    at: "done",
    job: undefined,
    came: { kind: "quality", report: { ...heldBack, rehearsed: false } },
  };

  it("gives the yes in the panel the waiting record names, below what the choice comes to", () => {
    tuning({ work: [readHeld] });
    expect(within(panel()).getByText(m.work_held())).toBeVisible();
    expect(m.work_held()).toContain(
      within(panel()).getByRole("heading", { level: 2 }).textContent,
    );
    const yes = within(asked()).getByRole("button", {
      name: m.action_quality_anyway(),
    });
    const comes = within(asked()).getByText(m.quality_choice_held());
    expect(comes.compareDocumentPosition(yes)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("gives no yes for a choice held unread, and lets it be chosen again there", () => {
    tuning({ work: [heldAsked] });
    expect(within(panel()).getByText(m.work_held())).toBeVisible();
    expect(
      within(panel()).queryByRole("button", {
        name: m.action_quality_anyway(),
      }),
    ).toBeNull();
    expect(
      within(panel()).getByRole("button", { name: m.action_quality_choose() }),
    ).toBeVisible();
  });

  it("leaves nothing waiting for a yes once the yes is given", async () => {
    let work: readonly Work[] = [readHeld, heldAsked];
    const ondrop = (id: string) => {
      work = work.filter((one) => one.id !== id);
    };
    tuning({ work, ondrop });
    expect(screen.getAllByText(m.eyebrow_held())).toHaveLength(2);
    await press(m.action_quality_anyway());
    cleanup();
    tuning({ work });
    expect(screen.queryByText(m.eyebrow_held())).toBeNull();
  });
});
