import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Settings from "./Settings.svelte";
import { curated, inForce, readSync, syncedCurators, tuner } from "./tuned";
import { wouldSync } from "../api/qualities";
import type { Freshness } from "../lib/freshness";
import { qualityLines, type Tuned } from "../lib/tuned";
import type { Tuner } from "../lib/tuning";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 6 };

/** The settings screen, with the quality read as given and its asking handed this. */
function tuning(over: Partial<Tuner> = {}, quality: Tuned = curated): void {
  render(Settings, {
    quality: { ok: true, value: quality },
    freshness: answered,
    tuner: { ...tuner, ...over },
  });
}

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.quality_asked() });

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

describe("holding the curators to the choice, on the settings screen", () => {
  it("reads what it would change before anything is written", async () => {
    const onask = vi.fn();
    tuning({ onask });

    await press(m.action_sync());
    expect(onask).toHaveBeenCalledWith({
      doing: "quality-sync",
      rehearse: true,
    });
  });

  it.each([
    ["no sync is answered", inForce],
    ["the sync serves no curator", { ...curated, sync: [] }],
  ])("offers nothing where %s", (_where, quality) => {
    tuning({}, quality);
    expect(screen.queryByRole("button", { name: m.action_sync() })).toBeNull();
  });

  it("lists each curator's changes under the reading, above a yes that writes them", async () => {
    const onask = vi.fn();
    const ondrop = vi.fn();
    tuning({ work: [readSync], onask, ondrop });

    const reading = within(asked()).getByRole("region", {
      name: m.quality_sync_title(),
    });
    expect(within(reading).getByText(m.quality_sync_prose())).toBeVisible();
    const lines = within(asked()).getByRole("list", { name: m.came_heading() });
    for (const line of qualityLines(wouldSync)) {
      expect(within(lines).getByText(line)).toBeInTheDocument();
    }

    await press(m.action_sync_yes());
    expect(onask).toHaveBeenCalledWith({ doing: "quality-sync" });
    await press(m.action_leave_as_is());
    expect(ondrop).toHaveBeenCalledWith(readSync.id);
    expect(asked()).toHaveFocus();
  });

  it("silences the controls while something is asked", () => {
    tuning({ busy: true, work: [readSync] });
    for (const label of [m.action_sync(), m.action_sync_yes()]) {
      expect(screen.getByRole("button", { name: label })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    }
  });

  it("says what writing them came to, with no reading left standing", () => {
    tuning({ work: [syncedCurators] });
    expect(
      within(asked()).queryByRole("region", { name: m.quality_sync_title() }),
    ).toBeNull();
    expect(within(asked()).getByText(m.doing_sync_title())).toBeVisible();
    expect(within(asked()).getByText(m.came_sync_written())).toBeVisible();
  });
});
