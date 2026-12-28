import { screen, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import { board } from "./Dashboard.testing";
import { enterer } from "./enterings";
import { controls } from "./fixture";
import type { Work } from "../lib/work";
import * as m from "../paraglide/messages.js";

const line = "Waiting: a backup holds the stack.";

/** A secret entered, whose job waits for its turn. */
const entering: Work = {
  id: "92",
  doing: "settings-secret",
  scoped: false,
  given: { secret: "gluetun:wireguard-key" },
  at: "under-way",
  job: "7d2a",
};

/** The overview, over a line said by one job and the records it draws. */
function overview(work: readonly Work[]): void {
  board(
    {
      controls: { ...controls, waiting: line },
      enterer: { ...enterer, work },
    },
    (job) => (job === "7d2a" ? [line] : []),
  );
}

describe("what a job says on the overview", () => {
  it("stands beside its record alone where another panel draws that", () => {
    overview([entering]);
    expect(screen.getAllByText(line)).toHaveLength(1);
    expect(
      within(
        screen.getByRole("status", { name: m.secret_entered() }),
      ).getByText(line),
    ).toBeInTheDocument();
  });

  it("is said by itself where no record on it is of that job", () => {
    overview([]);
    expect(screen.getByText(m.waiting_still())).toBeInTheDocument();
    expect(screen.getByText(line)).toBeInTheDocument();
  });
});
