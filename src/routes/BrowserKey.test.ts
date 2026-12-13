import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Settings from "./Settings.svelte";
import { keyer } from "./keyings";
import { browsing, yubikey } from "../api/keylists";
import type { Keyer } from "./keying.svelte";
import type { Freshness } from "../lib/freshness";
import { backingLine } from "../lib/phones";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

/** The operator's password, made afresh for each run. */
const password = crypto.randomUUID();

/** The settings screen, with keeping keys handed this. */
function drawn(over: Partial<Keyer> = {}): void {
  render(Settings, {
    quality: undefined,
    freshness: answered,
    keyer: { ...keyer, ...over },
  });
}

const phones = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_phones() });

const keys = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_keys() });

const browser = (): HTMLElement =>
  within(phones()).getByRole("region", { name: m.browser_title() });

const button = (within_: HTMLElement, label: string): HTMLElement =>
  within(within_).getByRole("button", { name: label });

describe("this browser's key, on the settings screen", () => {
  it("says a browser's key needs the console by its name over https where it is not", () => {
    drawn({ keyable: false });
    expect(within(browser()).getByText(m.browser_unkeyable())).toBeVisible();
    expect(within(browser()).queryAllByRole("button")).toHaveLength(0);
  });

  it("registers it under the name typed with the password, letting go of the password", async () => {
    const onask = vi.fn();
    drawn({ onask, phones: { ok: true, value: browsing } });
    const register = button(browser(), m.action_browser_register());
    expect(register).toHaveAttribute("aria-disabled", "true");
    await userEvent.type(
      within(browser()).getByLabelText(m.browser_name()),
      " yubikey ",
    );
    await userEvent.type(
      within(browser()).getByLabelText(m.keys_password()),
      password,
    );
    await userEvent.click(register);
    expect(onask).toHaveBeenCalledWith({
      doing: "device-key-register",
      name: "yubikey",
      password,
    });
    expect(within(browser()).getByLabelText(m.keys_password())).toHaveValue("");
  });

  it("lists a browser's key with the phones' by its backing", () => {
    drawn({ phones: { ok: true, value: browsing } });
    const listed = within(phones()).getByRole("list", {
      name: m.phones_said(),
    });
    const entry = within(listed)
      .getByRole("heading", { name: "yubikey" })
      .closest("li");
    expect(entry).not.toBeNull();
    expect(
      within(entry as HTMLElement).getByText(backingLine(yubikey.backing)),
    ).toBeVisible();
  });

  it("offers importing metadata where none is kept, saying where to download it", async () => {
    const onask = vi.fn();
    drawn({ onask });
    const section = within(browser()).getByRole("region", {
      name: m.metadata_title(),
    });
    expect(within(section).getByText(m.metadata_prose())).toBeVisible();
    const importing = button(section, m.action_metadata_import());
    expect(importing).toHaveAttribute("aria-disabled", "true");
    await userEvent.upload(
      within(section).getByLabelText(m.metadata_file()),
      new File(["eyJ.blob.sig"], "blob.jwt", { type: "application/jwt" }),
    );
    await userEvent.type(
      within(browser()).getByLabelText(m.keys_password()),
      password,
    );
    await vi.waitFor(() => {
      expect(button(section, m.action_metadata_import())).not.toHaveAttribute(
        "aria-disabled",
        "true",
      );
    });
    await userEvent.click(button(section, m.action_metadata_import()));
    expect(onask).toHaveBeenCalledWith({
      doing: "device-key-metadata-import",
      metadata: "eyJ.blob.sig",
      password,
    });
    expect(within(browser()).getByLabelText(m.keys_password())).toHaveValue("");
  });

  it("forgets the file when the choice is emptied", async () => {
    drawn();
    const section = within(browser()).getByRole("region", {
      name: m.metadata_title(),
    });
    const input = within(section).getByLabelText(m.metadata_file());
    await userEvent.upload(
      input,
      new File(["eyJ.blob.sig"], "blob.jwt", { type: "application/jwt" }),
    );
    await userEvent.type(
      within(browser()).getByLabelText(m.keys_password()),
      password,
    );
    await userEvent.upload(input, []);
    await vi.waitFor(() => {
      expect(button(section, m.action_metadata_import())).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    });
  });

  it("offers no import where metadata is kept, until a refusal names it", () => {
    drawn({ phones: { ok: true, value: browsing } });
    expect(
      within(browser()).queryByRole("region", { name: m.metadata_title() }),
    ).toBeNull();
  });

  it("offers the import again where a refusal names the metadata, showing lemonfiber's words", () => {
    const said = "No authenticator metadata is imported.";
    drawn({
      phones: { ok: true, value: browsing },
      metadataNamed: true,
      browserSaid: said,
    });
    expect(
      within(browser()).getByRole("region", { name: m.metadata_title() }),
    ).toBeVisible();
    expect(
      within(
        within(browser()).getByRole("status", { name: m.browser_asked() }),
      ).getByText(said),
    ).toBeVisible();
  });
});

describe("a browser's key in place of the password, where a mint asks for the operator", () => {
  it("offers each standing browser key, and mints with it asking no password", async () => {
    const onask = vi.fn();
    drawn({ onask, phones: { ok: true, value: browsing } });
    const proving = within(keys()).getByRole("radiogroup", {
      name: m.keys_prove_said(),
    });
    expect(within(proving).getAllByRole("radio")).toHaveLength(2);
    await userEvent.type(within(keys()).getByLabelText(m.keys_name()), "home");
    await userEvent.click(
      within(proving).getByRole("radio", {
        name: m.keys_prove_browser({ name: "yubikey" }),
      }),
    );
    expect(within(keys()).queryByLabelText(m.keys_password())).toBeNull();
    await userEvent.click(button(keys(), m.action_keys_mint()));
    expect(onask).toHaveBeenCalledWith({
      doing: "device-key-challenge",
      mint: { name: "home", scope: "read", purpose: "home-assistant" },
      claim: false,
      key: { name: "yubikey", credential: yubikey.credential },
    });
  });

  it("goes back to the password when it is chosen again", async () => {
    const onask = vi.fn();
    drawn({ onask, phones: { ok: true, value: browsing } });
    const proving = within(keys()).getByRole("radiogroup", {
      name: m.keys_prove_said(),
    });
    await userEvent.click(
      within(proving).getByRole("radio", {
        name: m.keys_prove_browser({ name: "yubikey" }),
      }),
    );
    await userEvent.click(
      within(proving).getByRole("radio", { name: m.keys_prove_password() }),
    );
    await userEvent.type(within(keys()).getByLabelText(m.keys_name()), "home");
    await userEvent.type(
      within(keys()).getByLabelText(m.keys_password()),
      password,
    );
    await userEvent.click(button(keys(), m.action_keys_mint()));
    expect(onask).toHaveBeenCalledWith({
      doing: "key-mint",
      minting: {
        name: "home",
        scope: "read",
        purpose: "home-assistant",
        password,
      },
    });
  });

  it("offers no choice where this console may not ask a browser key", () => {
    drawn({ keyable: false, phones: { ok: true, value: browsing } });
    expect(
      within(keys()).queryByRole("radiogroup", { name: m.keys_prove_said() }),
    ).toBeNull();
  });
});
