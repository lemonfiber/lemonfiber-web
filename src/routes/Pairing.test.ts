import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Settings from "./Settings.svelte";
import {
  effsForm,
  made,
  material,
  pairer,
  read,
  reading,
  repaired,
  repinned,
  zeroesForm,
} from "./paired";
import type { Freshness } from "../lib/freshness";
import type { Pairer } from "../lib/pairing";
import type { Work } from "../lib/work";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 3 };

/** The settings screen, with a phone paired from it. */
function pairing(over: Partial<Pairer> = {}): void {
  render(Settings, {
    quality: undefined,
    freshness: answered,
    pairer: { ...pairer, ...over },
  });
}

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.pairing_asked() });

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

describe("pairing a phone from the settings screen", () => {
  it("is not drawn where nothing answers it", () => {
    render(Settings, { quality: undefined, freshness: answered });
    expect(
      screen.queryByRole("region", { name: m.panel_pairing() }),
    ).toBeNull();
  });

  it("asks for fresh material, and puts the reader where it will land", async () => {
    const onask = vi.fn();
    pairing({ onask });

    await press(m.action_pair());

    expect(onask).toHaveBeenCalledWith({ doing: "companion-pair" });
    expect(asked()).toHaveFocus();
  });

  it("is silenced while a request is in flight", () => {
    pairing({ busy: true });
    expect(
      screen.getByRole("button", { name: m.action_pair() }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  // Typed entry is checked against the short form before the phone trusts
  // this machine, so the two are shown together.
  it("shows the line to type, and the short form to check it against", () => {
    pairing({ work: [made] });

    const shown = within(asked()).getByRole("region", {
      name: m.pairing_title(),
    });
    expect(within(shown).getByText(material.written)).toBeVisible();
    expect(within(shown).getByText(zeroesForm)).toBeVisible();
    expect(within(asked()).getByText(material.replacing)).toBeVisible();
  });

  // The short form is lemonfiber's, carried with the material it belongs to,
  // so fresher material brings its own rather than keeping the last one's.
  it("shows the short form the newest material came with", () => {
    const fs = "Z9JL-Q3PK-BZ6M-HRQZ";
    const newer: Work = {
      id: "63",
      doing: "companion-pair",
      scoped: false,
      given: {},
      at: "done",
      job: undefined,
      came: {
        kind: "pairing",
        report: {
          ...material,
          compare: fs,
          material: { ...material.material, fingerprint: "f".repeat(64) },
        },
      },
    };
    pairing({ work: [newer, made] });

    const shown = within(asked()).getByRole("region", {
      name: m.pairing_title(),
    });
    expect(within(shown).getByText(fs)).toBeVisible();
    expect(within(shown).queryByText(zeroesForm)).toBeNull();
  });

  it("shows nothing to type before any material has come back", () => {
    pairing({
      work: [
        {
          id: "62",
          doing: "companion-pair",
          scoped: false,
          given: {},
          at: "under-way",
          job: "5c63",
        },
      ],
    });
    expect(within(asked()).getByText(m.doing_pair_title())).toBeVisible();
    expect(
      screen.queryByRole("region", { name: m.pairing_title() }),
    ).toBeNull();
  });

  it("puts a record away when asked", async () => {
    const ondrop = vi.fn();
    pairing({ work: [made], ondrop });

    await press(m.action_hide_record());

    expect(ondrop).toHaveBeenCalledWith(made.id);
    expect(asked()).toHaveFocus();
  });

  it("presses to nothing where nothing answers the controls", async () => {
    pairing({ work: [made] });
    await press(m.action_hide_record());
    await press(m.action_pair());
    expect(within(asked()).getByText(m.doing_pair_title())).toBeVisible();
  });
});

describe("replacing the certificate phones pin from the settings screen", () => {
  const offered = (): HTMLElement =>
    within(asked()).getByRole("region", {
      name: m.pairing_certificate_title(),
    });

  const yes = m.action_certificate_replace_yes({ offer: "c2d3b1eb" });

  it("asks for the reading first, and puts the reader where it will land", async () => {
    const onask = vi.fn();
    pairing({ onask });

    await press(m.action_certificate());

    expect(onask).toHaveBeenCalledWith({ doing: "companion-certificate" });
    expect(asked()).toHaveFocus();
  });

  it("lets go of a password typed under an older reading when read again", async () => {
    pairing({ work: [read] });
    const typed = screen.getByLabelText(m.keys_password());
    await userEvent.type(typed, "correct horse battery");

    await press(m.action_certificate());

    expect(typed).toHaveValue("");
  });

  it("is silenced while a request is in flight", () => {
    pairing({ busy: true });
    expect(
      screen.getByRole("button", { name: m.action_certificate() }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("shows what replacing it would do, above a yes naming the reading", () => {
    pairing({ work: [read] });

    expect(within(offered()).getByText(reading.consequence)).toBeVisible();
    expect(within(offered()).getByText(reading.browsers)).toBeVisible();
    expect(
      within(offered()).getByText(
        m.came_certificate_presented({ compare: zeroesForm }),
      ),
    ).toBeVisible();
    expect(within(offered()).getByRole("button", { name: yes })).toBeVisible();
  });

  // There is no bare yes: the password goes with it, and nothing keeps it.
  it("says yes only with the password, and lets go of it once sent", async () => {
    const onask = vi.fn();
    pairing({ work: [read], onask });

    await press(yes);
    expect(onask).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: yes })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    const typed = screen.getByLabelText(m.keys_password());
    await userEvent.type(typed, "correct horse battery");
    await press(yes);

    expect(onask).toHaveBeenCalledWith({
      doing: "companion-certificate",
      offer: "c2d3b1eb",
      password: "correct horse battery",
    });
    expect(typed).toHaveValue("");
    expect(asked()).toHaveFocus();
  });

  it("leaves the certificate as is, putting the reading and the password away", async () => {
    const ondrop = vi.fn();
    pairing({ work: [read], ondrop });

    const typed = screen.getByLabelText(m.keys_password());
    await userEvent.type(typed, "correct horse battery");
    await press(m.action_leave_as_is());

    expect(ondrop).toHaveBeenCalledWith(read.id);
    expect(typed).toHaveValue("");
    expect(asked()).toHaveFocus();
  });

  it("shows the new material as soon as the replacement is answered", () => {
    pairing({ work: [repinned, read, made] });

    expect(
      screen.queryByRole("region", { name: m.pairing_certificate_title() }),
    ).toBeNull();
    const shown = within(asked()).getByRole("region", {
      name: m.pairing_title(),
    });
    expect(within(shown).getByText(repaired.written)).toBeVisible();
    expect(within(shown).getByText(effsForm)).toBeVisible();
    expect(within(shown).queryByText(material.written)).toBeNull();
    expect(
      within(asked()).getByText(m.came_certificate_replaced()),
    ).toBeVisible();
  });
});
