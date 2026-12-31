import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Settings from "./Settings.svelte";
import { fillMade, filler } from "./fillings";
import { installMade, installRead, plugger } from "./pluggings";
import { plugins } from "../api/installs";
import { wiring } from "../api/wirings";
import type { Freshness } from "../lib/freshness";
import type { Filler } from "../lib/filling";
import type { Work } from "../lib/work";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

/** The settings screen with one piece of work on a plugin, and choosing a filler handed this. */
function drawn(work: Work, choosing: Filler | undefined): void {
  render(Settings, {
    quality: undefined,
    freshness: answered,
    plugins: { ok: true, value: plugins },
    wiring: { ok: true, value: wiring },
    plugger: { ...plugger, work: [work] },
    filler: choosing,
  });
}

const leads = () =>
  within(screen.getByRole("region", { name: m.leads_title() }));
const line = m.lead_contested({ capability: "subtitles", by: "jellyfin" });
const see = m.action_lead_see({ capability: "subtitles" });

describe("the choice an install leads to", () => {
  it("is named before the yes, and brings the reader to where it is made", async () => {
    const onask = vi.fn();
    drawn(installRead, { ...filler, onask });

    expect(leads().getByText(line)).toBeVisible();
    await userEvent.click(leads().getByRole("button", { name: see }));

    expect(document.activeElement).toContainElement(
      screen.getByRole("region", { name: m.fill_said() }),
    );
    expect(onask).not.toHaveBeenCalled();
  });

  it("is offered service by service once it is installed, and read first", async () => {
    const onask = vi.fn();
    drawn(installMade, { ...filler, onask });

    await userEvent.click(
      leads().getByRole("button", {
        name: m.action_lead_choose({ called: "Subtitle Fetch" }),
      }),
    );

    expect(onask).toHaveBeenCalledExactlyOnceWith({
      doing: "wiring-fill",
      capability: "subtitles",
      service: "subfetch",
      reason: undefined,
    });
    expect(document.activeElement).toContainElement(
      screen.getByRole("region", { name: m.fill_said() }),
    );
  });

  it("stays while another choice is made", () => {
    drawn(installMade, { ...filler, work: [fillMade] });
    expect(leads().getByText(line)).toBeVisible();
  });

  it("is said and leads nowhere where this page may not choose", () => {
    drawn(installRead, undefined);
    expect(leads().getByText(line)).toBeVisible();
    expect(screen.queryByRole("button", { name: see })).toBeNull();
  });
});
