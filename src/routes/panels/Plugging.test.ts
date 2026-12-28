import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import { quietStack } from "../../api/inflights";
import Plugging from "./Plugging.svelte";
import { tellingIn, type Telling } from "../telling";
import type { Plugger } from "../../lib/plugging";
import * as m from "../../paraglide/messages.js";

const line = "Installing interrupts sonarr and two downloads.";

/** An install under way, asked for from this page. */
const plugger: Plugger = {
  work: [
    {
      id: "8",
      doing: "plugin-install",
      scoped: false,
      given: { source: "komga" },
      at: "under-way",
      job: "5c63",
    },
  ],
  busy: false,
  asked: undefined,
  inflight: quietStack,
  onleave: () => undefined,
  onask: () => undefined,
  ondrop: () => undefined,
};

/** The page, over what each job says. */
function drawn(telling?: Telling): void {
  render(Plugging, {
    props: { plugger, called: new Map() },
    ...(telling === undefined ? {} : { context: tellingIn(telling) }),
  });
}

describe("what an install says while it runs", () => {
  it("stands beside the install, on the page it was asked for from", () => {
    drawn((job) => (job === "5c63" ? [line] : ["Not this one."]));
    expect(
      screen.getByRole("list", { name: m.telling_heading() }),
    ).toHaveTextContent(line);
    expect(screen.queryByText("Not this one.")).toBeNull();
  });

  it("is no list where it said nothing, or nothing listens", () => {
    drawn();
    expect(
      screen.queryByRole("list", { name: m.telling_heading() }),
    ).toBeNull();
  });
});
