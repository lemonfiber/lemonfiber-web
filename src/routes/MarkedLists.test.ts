import { render, screen, within } from "@testing-library/svelte";
import type { Reading } from "@lemonfiber/sdk-ts";
import { describe, expect, it } from "vitest";
import { board, changed } from "./Dashboard.testing";
import { stack } from "./fixture";
import { keeper, kept } from "./keeping";
import { planRecord, updater } from "./lined";
import Marked from "./panels/Marked.svelte";
import Settings from "./Settings.svelte";
import Storage from "./Storage.svelte";
import { catalogue } from "../api/catalogues";
import { leaving, stranger } from "../api/leavings";
import { leftRunning, stoppedAgain, withheld } from "../api/marks";
import type { Freshness } from "../lib/freshness";
import { markLines, type Mark } from "../lib/marked";
import type { Stack } from "../lib/wire";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

/** The status, with one mark on `service`. */
const marking = (
  service: string,
  mark: Mark = stoppedAgain,
): Reading<Stack> => ({
  ok: true,
  value: { ...stack, marked: [{ ...mark, service }] },
});

/** The settings screen, over how each service stands. */
function settings(services: Reading<Stack> | undefined): void {
  render(Settings, {
    quality: undefined,
    freshness: answered,
    services,
    catalogue: { ok: true, value: catalogue },
    outbound: { ok: true, value: leaving },
    updater: { ...updater, work: [planRecord] },
  });
}

/** The disk screen, over how each service stands. */
function storage(services: Reading<Stack>): void {
  render(Storage, {
    disk: undefined,
    live: { kind: "never" },
    diagnosis: undefined,
    read: answered,
    keeping: { keeper, archives: { ok: true, value: kept }, services },
  });
}

/** The whole of one mark, on the row that lists its service. */
function told(row: HTMLElement, mark: Mark, name: string): void {
  expect(row).toHaveTextContent(m.marked_tag_stopped());
  for (const line of markLines(mark, name)) {
    expect(within(row).getByText(line)).toBeVisible();
  }
}

const panel = (name: string): HTMLElement =>
  screen.getByRole("region", { name });

const rowOf = (within_: HTMLElement, text: string): HTMLElement =>
  within(within_).getByText(text).closest("li") ??
  expect.fail("the service has a row of its own");

describe("a service a proof it owed did not hold for, wherever it is listed", () => {
  it("is marked in the catalogue, and no other service is", () => {
    const [first, second] = catalogue.services;
    settings(marking(first?.id ?? ""));

    const held = panel(m.panel_catalogue());
    told(rowOf(held, first?.name ?? ""), stoppedAgain, first?.name ?? "");
    expect(rowOf(held, second?.name ?? "")).not.toHaveTextContent(
      m.marked_tag_stopped(),
    );
  });

  it("is marked where what its requests are is listed", () => {
    settings(marking(stranger.service));

    told(
      rowOf(panel(m.panel_outbound()), stranger.service),
      stoppedAgain,
      stranger.service,
    );
  });

  it("is marked at the step an update takes with it", () => {
    const came = planRecord.at === "done" ? planRecord.came : undefined;
    const step = came?.kind === "update" ? came.report.changes[0] : undefined;
    const service = step?.service ?? expect.fail("the plan holds a step");
    settings(marking(service));

    const plan = panel(m.update_plan_title());
    for (const line of markLines(stoppedAgain, service)) {
      expect(within(plan).getByText(line)).toBeVisible();
    }
  });

  it("is marked where it can be backed up alone", () => {
    const [one] = stack.services;
    storage(marking(one?.id ?? ""));

    told(
      rowOf(
        screen.getByRole("list", { name: m.backups_services() }),
        one?.name ?? "",
      ),
      stoppedAgain,
      one?.name ?? "",
    );
  });

  it("is marked where its runs are listed", () => {
    board({
      programs: marking("configarr"),
      moment: changed({
        scheduled: [
          {
            id: "configarr",
            name: "Configarr",
            fired: true,
            health: "succeeded",
            running: false,
            skipped: 0,
            last: null,
          },
        ],
      }),
      flow: "live",
    });

    for (const line of markLines(stoppedAgain, "Configarr")) {
      expect(within(panel(m.panel_scheduled())).getByText(line)).toBeVisible();
    }
  });

  it("is said to be left running, and to have more than is shown, where the read withholds it", () => {
    const [first] = catalogue.services;
    settings(marking(first?.id ?? "", withheld(leftRunning)));

    const row = rowOf(panel(m.panel_catalogue()), first?.name ?? "");
    expect(row).toHaveTextContent(m.marked_tag_running());
    expect(row).toHaveTextContent(m.marked_withheld_running());
  });

  it("carries no mark where how the services stand could not be read, and that is said once with why", () => {
    settings({
      ok: false,
      problem: { kind: "unreachable", message: "Nothing answered." },
    });

    const said = screen.getByText(m.marked_unread()).closest('[role="status"]');
    expect(said).toBeVisible();
    expect(said).toHaveTextContent("Nothing answered.");

    expect(panel(m.panel_catalogue())).not.toHaveTextContent(
      m.marked_tag_stopped(),
    );
  });

  it.each([
    ["has not answered yet", undefined],
    ["was read", marking("sonarr")],
  ])("is not said to be unread where how the services stand %s", (_, read) => {
    settings(read);

    expect(screen.queryByText(m.marked_unread())).toBeNull();
  });

  it("carries no mark where nothing holds one", () => {
    const { container } = render(Marked, { service: "sonarr", name: "Sonarr" });

    expect(container.textContent.trim()).toBe("");
  });
});
