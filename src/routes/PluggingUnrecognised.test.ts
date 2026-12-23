import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Settings from "./Settings.svelte";
import { installOffer, installRead, plugger } from "./pluggings";
import { plugins } from "../api/installs";
import {
  crossing,
  guarding,
  readInstall,
  signIn,
  wouldInstall,
} from "../api/plugs";
import { readRun, refresh, refreshables, runOffer } from "../api/proofs";
import type { Freshness } from "../lib/freshness";
import { recipeLines, takingLines } from "../lib/plugged";
import type { Plug, Plugger } from "../lib/plugging";
import type { Work } from "../lib/work";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

/** The settings screen, with the plugins read and acting on them handed this. */
function drawn(given: Plugger, installed = plugins): void {
  render(Settings, {
    quality: undefined,
    freshness: answered,
    plugins: { ok: true, value: installed },
    plugger: given,
  });
}

/** A record of reading one act, answered with this report. */
const answeredWith = (
  doing: Work["doing"],
  given: Work["given"],
  report: unknown,
): Work => ({
  id: "70",
  doing,
  scoped: false,
  given,
  at: "done",
  job: undefined,
  came: { kind: "plugins", report: report as typeof readInstall },
});

/** A record of reading an install that would come to this. */
const reading = (install: unknown): Work =>
  answeredWith("plugin-install", installRead.given, {
    ...readInstall,
    install,
  });

const offer = (): HTMLElement =>
  within(screen.getByRole("status", { name: m.plug_asked() })).getByRole(
    "region",
    { name: m.plug_offer_title() },
  );

const installYes = (): HTMLElement =>
  within(offer()).getByRole("button", {
    name: m.action_plug_install_yes({ offer: installOffer }),
  });

/** That the yes is off, and pressing it asks nothing. */
async function yesIsWithheld(
  yes: HTMLElement,
  onask: ReturnType<typeof vi.fn>,
): Promise<void> {
  expect(yes).toHaveAttribute("aria-disabled", "true");
  await userEvent.click(yes);
  expect(onask).not.toHaveBeenCalled();
}

describe("an install whose reading carries a word this page has no word for", () => {
  it("shows a privileged shape it has no word for, offers no switch for it, and withholds the yes", async () => {
    const onask = vi.fn<(plug: Plug) => void>();
    const taking = { ...guarding, shape: "gpu-passthrough" };
    drawn({
      ...plugger,
      work: [reading({ ...wouldInstall, taking: [taking] })],
      onask,
    });

    for (const line of takingLines(taking as typeof guarding)) {
      expect(within(offer()).getByText(line)).toBeVisible();
    }
    expect(within(offer()).getByText(/gpu-passthrough/)).toBeVisible();
    expect(
      within(offer()).queryByRole("button", {
        name: m.plug_approve({ approval: guarding.approval }),
      }),
    ).toBeNull();
    expect(
      within(offer()).getAllByText(m.act_unrecognised()).length,
    ).toBeGreaterThanOrEqual(1);
    await yesIsWithheld(installYes(), onask);
  });

  it("names a credential held by someone it has no word for, offers no switch for it, and withholds the yes", async () => {
    const onask = vi.fn<(plug: Plug) => void>();
    drawn({
      ...plugger,
      work: [
        reading({
          ...wouldInstall,
          granting: [{ ...crossing, owner: "household" }],
        }),
      ],
      onask,
    });

    expect(
      within(offer()).getByText(
        m.grant_carries_unrecognised({ credential: crossing.credential }),
        { exact: false },
      ),
    ).toBeVisible();
    expect(
      within(offer()).queryByRole("button", {
        name: m.plug_approve({ approval: crossing.approval }),
      }),
    ).toBeNull();
    expect(
      within(offer()).getAllByText(m.act_unrecognised()).length,
    ).toBeGreaterThanOrEqual(1);
    await yesIsWithheld(installYes(), onask);
  });

  it("says a recipe runs at a time it has no word for, offers no switch for what it releases, and withholds the yes", async () => {
    const onask = vi.fn<(plug: Plug) => void>();
    const nightly = { ...signIn, on: "nightly" };
    drawn({
      ...plugger,
      work: [
        reading({
          ...wouldInstall,
          would: { ...wouldInstall.would, recipes: [nightly] },
        }),
      ],
      onask,
    });

    expect(
      within(offer()).getByText(m.plug_recipe_on_unrecognised()),
    ).toBeVisible();
    expect(
      within(offer()).getByText(signIn.why, { exact: false }),
    ).toBeVisible();
    expect(
      within(offer()).queryByRole("button", {
        name: m.plug_approve({ approval: "api_key@opensubtitles" }),
      }),
    ).toBeNull();
    expect(
      within(offer()).getAllByText(m.act_unrecognised()).length,
    ).toBeGreaterThanOrEqual(1);
    await yesIsWithheld(installYes(), onask);
  });

  it("still offers each switch and the yes where every word is one it knows", async () => {
    const onask = vi.fn<(plug: Plug) => void>();
    drawn({
      ...plugger,
      work: [reading({ ...wouldInstall, taking: [guarding] })],
      onask,
    });

    expect(within(offer()).queryByText(m.act_unrecognised())).toBeNull();
    await userEvent.click(
      within(offer()).getByRole("button", {
        name: m.plug_approve({ approval: guarding.approval }),
      }),
    );
    expect(installYes()).toHaveAttribute("aria-disabled", "false");
    await userEvent.click(installYes());
    expect(onask).toHaveBeenLastCalledWith(
      expect.objectContaining({ approved: [guarding.approval] }),
    );
  });
});

describe("running a recipe whose reading says it runs at a time this page has no word for", () => {
  it("says so, offers no switch for what it releases, and withholds the yes once every input is typed", async () => {
    const onask = vi.fn<(plug: Plug) => void>();
    const nightly = { ...refresh, on: "nightly" } as unknown as typeof refresh;
    const run = answeredWith(
      "plugin-run",
      { plugin: "subtitle-fetch", recipe: "refresh" },
      { ...readRun, demand: { ...readRun.demand, recipe: nightly } },
    );
    drawn({ ...plugger, work: [run], onask }, refreshables);

    for (const line of recipeLines(nightly)) {
      expect(
        within(offer()).getAllByText(line, { exact: false })[0],
      ).toBeVisible();
    }
    await userEvent.type(
      within(offer()).getByRole("textbox", { name: "Which account signs in?" }),
      "household",
    );
    await userEvent.type(
      within(offer()).getByLabelText("What does it sign in with?"),
      "letters",
    );
    expect(
      within(offer()).queryByRole("button", {
        name: m.plug_approve({ approval: "api_key@opensubtitles" }),
      }),
    ).toBeNull();
    await yesIsWithheld(
      within(offer()).getByRole("button", {
        name: m.action_plug_run_yes({ offer: runOffer }),
      }),
      onask,
    );
  });
});
