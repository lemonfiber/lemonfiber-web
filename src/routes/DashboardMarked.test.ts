import { screen, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import { stack } from "./fixture";
import { board } from "./Dashboard.testing";
import {
  leftRunning,
  stoppedAgain,
  stoppedUnlisted,
  withheld,
} from "../api/marks";
import { markLines, type Mark } from "../lib/marked";
import * as m from "../paraglide/messages.js";

/** The overview, with the status read carrying these marks. */
function marking(marked: readonly Mark[]): void {
  board({ programs: { ok: true, value: { ...stack, marked: [...marked] } } });
}

const panel = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_programs() });

/** Where the panel tells each mark, found by its heading. */
const told = (): HTMLElement =>
  screen.getByText(m.marked_heading()).parentElement ??
  expect.fail("the heading stands on its own");

describe("a service a proof it owed did not hold for, among the programs", () => {
  it("puts each marked service's row first, those left running before those stopped again, tagged with how it stands", () => {
    marking([stoppedAgain, leftRunning]);
    const rows = within(panel())
      .getAllByRole("row")
      .filter((one) => within(one).queryAllByRole("cell").length > 0);
    expect(rows[0]).toHaveTextContent("Sonarr");
    expect(rows[0]).toHaveTextContent(m.marked_tag_running());
    expect(rows[1]).toHaveTextContent("Prowlarr");
    expect(rows[1]).toHaveTextContent(m.marked_tag_stopped());
    for (const row of rows.slice(2)) {
      expect(row).not.toHaveTextContent(m.marked_tag_running());
      expect(row).not.toHaveTextContent(m.marked_tag_stopped());
    }
  });

  it("tells each mark in full under the table, left running first, by the service's name or its id where no row lists it", () => {
    marking([stoppedUnlisted, stoppedAgain, leftRunning]);
    const items = within(told()).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    const lines = [
      markLines(leftRunning, "Sonarr"),
      markLines(stoppedUnlisted),
      markLines(stoppedAgain, "Prowlarr"),
    ];
    lines.forEach((said, at) => {
      for (const line of said) {
        expect(within(items[at] ?? panel()).getByText(line)).toBeVisible();
      }
    });
    expect(items[1]).toHaveTextContent("subnzb");
  });

  it("says the proofs and the reason are not shown here where the read withholds them, and names none", () => {
    marking([withheld(stoppedAgain), withheld(leftRunning)]);
    expect(within(told()).getByText(m.marked_withheld())).toBeVisible();
    expect(within(told()).getByText(m.marked_withheld_running())).toBeVisible();
    expect(told()).not.toHaveTextContent("indexer-search");
    expect(told()).not.toHaveTextContent("series-lookup");
    expect(told()).not.toHaveTextContent("30 seconds");
  });

  it("says nothing of marks where no service carries one", () => {
    marking([]);
    expect(screen.queryByText(m.marked_heading())).toBeNull();
    expect(panel()).not.toHaveTextContent(m.marked_tag_running());
  });
});
