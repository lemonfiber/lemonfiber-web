import { render, screen, within } from "@testing-library/svelte";
import type { Reading } from "@lemonfiber/sdk-ts";
import { describe, expect, it } from "vitest";
import Settings from "./Settings.svelte";
import {
  inventory,
  komgaGrant,
  staleKey,
  yoursGranted,
  yoursInventory,
  yoursWaiting,
} from "../api/credentials";
import {
  calledIn,
  grantLines,
  heldLines,
  strayGrantLines,
  type Inventory,
} from "../lib/credentials";
import { NONE_CALLED } from "../lib/whose";
import type { Freshness } from "../lib/freshness";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

/** The settings screen, with the credentials read. */
function reading(credentials: Reading<Inventory> | undefined): void {
  render(Settings, { quality: undefined, freshness: answered, credentials });
}

const panel = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_credentials() });

describe("the credentials, on the settings screen", () => {
  it("holds a place while nothing has answered", () => {
    reading(undefined);
    expect(within(panel()).getByText(m.waiting_answer())).toBeInTheDocument();
  });

  it("names each credential with everything said of it", () => {
    reading({ ok: true, value: inventory });
    const held = within(panel()).getByRole("list", {
      name: m.credential_said(),
    });
    expect(
      within(held).getByRole("heading", { name: staleKey.name }),
    ).toBeVisible();
    for (const line of heldLines(staleKey)) {
      expect(within(held).getByText(line)).toBeVisible();
    }
  });

  it("names each grant beside the credential it crosses, with nothing to press where this page may not act", () => {
    reading({ ok: true, value: inventory });
    const grants = within(panel()).getByRole("list", {
      name: m.credential_grants_said(),
    });
    const [line] = grantLines(komgaGrant, NONE_CALLED);
    expect(within(grants).getByText(line ?? "")).toBeVisible();
    expect(within(panel()).queryByRole("button")).toBeNull();
  });

  it("still names a grant whose credential is listed nowhere, under a heading of its own", () => {
    const elsewhere = {
      ...komgaGrant,
      credential: "sonarr.api_key",
      of: "sonarr",
    };
    reading({ ok: true, value: { ...inventory, grants: [elsewhere] } });
    const strays = within(panel()).getByRole("region", {
      name: m.credential_grants_stray(),
    });
    const [line] = strayGrantLines(elsewhere, NONE_CALLED);
    expect(within(strays).getByText(line ?? "")).toBeVisible();
    expect(
      within(panel()).queryByRole("list", { name: m.credential_grants_said() }),
    ).toBeNull();
  });

  it("says a grant of the operator's own as theirs, by the name this read gives it, and why the plugin's service waits for it", () => {
    reading({ ok: true, value: yoursInventory });
    const called = calledIn(yoursInventory);
    const waiting = grantLines(yoursWaiting, called);
    expect(waiting).toHaveLength(2);
    for (const line of waiting) {
      expect(within(panel()).getByText(line)).toBeVisible();
    }
    const strays = within(panel()).getByRole("region", {
      name: m.credential_grants_stray(),
    });
    const [granted] = strayGrantLines(yoursGranted, called);
    expect(within(strays).getByText(granted ?? "")).toBeVisible();
    expect(within(panel()).queryByText(/your own USENET_PASS/u)).toBeNull();
  });

  it("says what keeping them in files protects against, and what it does not", () => {
    reading({ ok: true, value: inventory });
    const protection = within(panel()).getByRole("region", {
      name: m.credential_protection(),
    });
    for (const said of [
      inventory.protection.summary,
      ...inventory.protection.against,
      ...inventory.protection.not_against,
    ]) {
      expect(within(protection).getByText(said)).toBeVisible();
    }
  });

  it("says so where the stack holds none", () => {
    reading({ ok: true, value: { ...inventory, held: [] } });
    expect(within(panel()).getByText(m.credential_none())).toBeVisible();
    expect(
      within(panel()).queryByRole("list", { name: m.credential_said() }),
    ).toBeNull();
  });

  it("says why they could not be read", () => {
    reading({ ok: false, problem: { kind: "refused", message: "No." } });
    expect(within(panel()).getByText("No.")).toBeVisible();
  });
});
