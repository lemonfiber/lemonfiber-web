import { render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { Fetching } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import Console from "./Console.svelte";
import {
  enveloped,
  fresh,
  here,
  key,
  stack,
  times,
  type Asked,
  type Says,
} from "./served";
import { degraded, fetchedAll, provedNow, unfound } from "../api/subtitles";
import * as m from "../paraglide/messages.js";

/** Where the settings screen reads where finding subtitles stands. */
const subtitles = "/api/subtitles";

/** The stream is never opened in these, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

/**
 * The settings screen, against a stack whose subtitles read answers as it is
 * told and whose work becomes what it is given.
 */
function subtitling(
  asked: Asked,
  read: Says = { status: 200, body: enveloped("subtitles", degraded) },
  becoming: readonly Says[] = [],
): void {
  globalThis.history.replaceState(undefined, "", "/settings");
  const sending = stack(
    { acting: {}, becoming, reading: { [subtitles]: read } },
    asked,
  );
  render(Console, {
    reaching: { at: here, token: key, sending, fetching: silent },
    onrefused: vi.fn(),
    pausing: () => Promise.resolve(),
  });
}

const panel = (): Promise<HTMLElement> =>
  screen.findByRole("region", { name: m.panel_subtitles() });

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.subtitles_asked() });

const film = m.subtitles_item_film({ id: "12" });
const series = m.subtitles_item_series({ id: "7" });
const episode = m.subtitles_item_episode({ id: "7", season: "2", number: "5" });

describe("subtitles, from the settings screen", () => {
  it("reads where finding stands on the way in, with each provider and each title missing a language", async () => {
    const sent = fresh();
    subtitling(sent);

    const drawn = await panel();
    expect(
      await within(drawn).findByText(m.subtitles_degraded()),
    ).toBeVisible();
    expect(
      within(drawn).getByText(m.subtitles_finder({ finder: "bazarr" })),
    ).toBeVisible();
    expect(
      within(drawn).getByText(m.subtitles_languages({ languages: "nl, en" })),
    ).toBeVisible();
    const providers = within(drawn).getByRole("list", {
      name: m.subtitles_providers(),
    });
    expect(within(providers).getAllByRole("listitem")).toHaveLength(5);
    expect(
      within(providers).getByText(m.subtitles_provider_paid()),
    ).toBeVisible();
    const missing = within(drawn).getByRole("list", {
      name: m.subtitles_missing(),
    });
    for (const name of [film, series, episode]) {
      expect(within(missing).getByText(name)).toBeVisible();
    }
    expect(
      within(missing).getByRole("button", {
        name: m.action_subtitles_fetch_one({ name: film }),
      }),
    ).toBeVisible();
    expect(
      within(missing).queryByRole("button", {
        name: m.action_subtitles_fetch_one({ name: episode }),
      }),
    ).toBeNull();
    expect(times(sent, subtitles)).toBe(1);
  });

  it("says a stack with no finder offers no provider and misses nothing", async () => {
    subtitling(fresh(), {
      status: 200,
      body: enveloped("subtitles", unfound),
    });

    const drawn = await panel();
    expect(
      await within(drawn).findByText(m.subtitles_unconfigured()),
    ).toBeVisible();
    expect(within(drawn).getByText(m.subtitles_no_languages())).toBeVisible();
    expect(within(drawn).getByText(m.subtitles_no_providers())).toBeVisible();
    expect(within(drawn).getByText(m.subtitles_none_missing())).toBeVisible();
  });

  it("says why where where finding stands could not be read", async () => {
    subtitling(fresh(), {
      status: 500,
      body: JSON.stringify({ error: "The finder could not be read." }),
    });

    const drawn = await panel();
    await waitFor(() => {
      expect(within(drawn).queryByText(m.subtitles_degraded())).toBeNull();
      expect(
        within(drawn).queryByRole("button", {
          name: m.action_subtitles_fetch_one({ name: film }),
        }),
      ).toBeNull();
    });
  });

  it("fetches every missing subtitle on a press, says what came of it, and reads again", async () => {
    const sent = fresh();
    subtitling(sent, undefined, [
      { status: 200, body: enveloped("subtitles", fetchedAll) },
    ]);
    const drawn = await panel();
    await within(drawn).findByText(m.subtitles_degraded());

    await userEvent.click(
      screen.getByRole("button", { name: m.action_subtitles_fetch() }),
    );

    expect(
      await within(asked()).findByText(
        m.came_subtitle_unfound({
          name: episode,
          language: "en",
          why: "No provider had it.",
        }),
      ),
    ).toBeInTheDocument();
    expect(
      within(asked()).getByText(m.doing_subtitles_fetch_title()),
    ).toBeVisible();
    expect(sent.posted).toStrictEqual([
      { at: "/api/actions/subtitles-fetch", body: "{}" },
    ]);
    await waitFor(() => {
      expect(times(sent, subtitles)).toBe(2);
    });
  });

  it("fetches one whole title by its kind and the curator's id for it", async () => {
    const sent = fresh();
    subtitling(sent, undefined, [
      { status: 200, body: enveloped("subtitles", fetchedAll) },
    ]);
    await panel();

    await userEvent.click(
      await screen.findByRole("button", {
        name: m.action_subtitles_fetch_one({ name: series }),
      }),
    );

    await waitFor(() => {
      expect(sent.posted).toStrictEqual([
        {
          at: "/api/actions/subtitles-fetch",
          body: JSON.stringify({ media_type: "tv", item_id: 7 }),
        },
      ]);
    });
  });

  it("proves the wiring on a press, says what the proof came to, and puts the record away", async () => {
    const sent = fresh();
    subtitling(sent, undefined, [
      { status: 200, body: enveloped("subtitles", provedNow) },
    ]);
    await panel();

    await userEvent.click(
      await screen.findByRole("button", { name: m.action_subtitles_prove() }),
    );

    expect(
      await within(asked()).findByText(m.subtitles_ready()),
    ).toBeInTheDocument();
    expect(sent.posted).toStrictEqual([
      { at: "/api/actions/subtitles-prove", body: "{}" },
    ]);

    await userEvent.click(
      within(asked()).getByRole("button", { name: m.action_hide_record() }),
    );
    expect(
      within(asked()).queryByText(m.doing_subtitles_prove_title()),
    ).toBeNull();
    expect(asked()).toHaveFocus();
  });
});
