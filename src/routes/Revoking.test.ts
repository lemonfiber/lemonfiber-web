import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Settings from "./Settings.svelte";
import {
  giveYoursRead,
  replaceMade,
  replaceRead,
  revokeMade,
  revokeRead,
  revoker,
} from "./revokings";
import {
  certified,
  endingKomga,
  inventory,
  komgaGrant,
  replacedCertificate,
  replaceOffer,
  replacingCertificate,
  revokedGrant,
  revokeOffer,
  givingYours,
  wouldGiveYours,
  yoursInventory,
  yoursWaiting,
} from "../api/credentials";
import { calledIn, grantLines } from "../lib/credentials";
import type { Freshness } from "../lib/freshness";
import {
  giveLines,
  replaceLines,
  revokedLines,
  revokeLines,
} from "../lib/revoked";
import type { Revoker } from "../lib/revoking";
import * as m from "../paraglide/messages.js";
import { NONE_CALLED } from "../lib/whose";

const answered: Freshness = { kind: "answered", secondsAgo: 5 };

/** The settings screen, with the credentials read and ending a grant handed this. */
function drawn(given: Revoker): void {
  render(Settings, {
    quality: undefined,
    freshness: answered,
    credentials: { ok: true, value: inventory },
    revoker: given,
  });
}

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.credential_readings_asked() });

const revoke = m.action_grant_revoke({
  plugin: komgaGrant.plugin,
  credential: komgaGrant.credential,
});

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

describe("ending a grant, on the settings screen", () => {
  it("reads what ending a grant would do before anything ends", async () => {
    const onask = vi.fn();
    drawn({ ...revoker, onask });

    await press(revoke);

    expect(onask).toHaveBeenCalledWith({
      doing: "credentials-revoke",
      plugin: "comic-shelf",
      credential: "komga.api_key",
    });
  });

  it("reads ending a grant whose credential is listed nowhere else too", async () => {
    const onask = vi.fn();
    const elsewhere = {
      ...komgaGrant,
      credential: "sonarr.api_key",
      of: "sonarr",
    };
    render(Settings, {
      quality: undefined,
      freshness: answered,
      credentials: { ok: true, value: { ...inventory, grants: [elsewhere] } },
      revoker: { ...revoker, onask },
    });

    await press(
      m.action_grant_revoke({
        plugin: "comic-shelf",
        credential: "sonarr.api_key",
      }),
    );
    expect(onask).toHaveBeenCalledWith({
      doing: "credentials-revoke",
      plugin: "comic-shelf",
      credential: "sonarr.api_key",
    });
  });

  it("offers granting the operator's own that waits, with why the plugin's service is not handed it, and reads it as theirs", async () => {
    const onask = vi.fn();
    render(Settings, {
      quality: undefined,
      freshness: answered,
      credentials: { ok: true, value: yoursInventory },
      revoker: { ...revoker, onask },
    });
    const called = calledIn(yoursInventory);
    const [, why] = grantLines(yoursWaiting, called);
    expect(why).toBe(
      m.grant_why_yours({
        plugin: "nzb-fetch",
        carried: m.grant_carries_yours({
          credential: "Usenet provider password",
        }),
      }),
    );
    expect(screen.getByText(why ?? "")).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", {
        name: m.action_grant_give({
          plugin: yoursWaiting.plugin,
          credential: yoursWaiting.credential,
        }),
      }),
    );
    expect(onask).toHaveBeenCalledWith({
      doing: "credentials-grant",
      plugin: "nzb-fetch",
      credential: "USENET_PASS",
    });
  });

  it("draws the reading of granting the operator's own as theirs, and that the next seed hands it to the plugin's service", () => {
    render(Settings, {
      quality: undefined,
      freshness: answered,
      credentials: { ok: true, value: yoursInventory },
      revoker: { ...revoker, work: [giveYoursRead] },
    });
    const lines = giveLines(givingYours, calledIn(wouldGiveYours));
    expect(lines).toContain(
      m.credential_grant_seed_yours({ capability: "download.usenet" }),
    );
    const reading = screen.getByRole("region", {
      name: m.credential_grant_title(),
    });
    for (const line of lines) {
      expect(within(reading).getByText(line)).toBeVisible();
    }
  });

  it("silences the control while something is being asked", () => {
    drawn({ ...revoker, busy: true });
    expect(screen.getByRole("button", { name: revoke })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("draws the reading, labelled as nothing ended yet, above a yes naming it", async () => {
    const onask = vi.fn();
    drawn({ ...revoker, work: [revokeRead], onask });

    const reading = within(asked()).getByRole("region", {
      name: m.credential_revoke_title(),
    });
    expect(
      within(reading).getByText(
        m.credential_revoke_prose({ offer: revokeOffer }),
      ),
    ).toBeVisible();
    for (const line of revokeLines(endingKomga, NONE_CALLED)) {
      expect(within(reading).getByText(line)).toBeVisible();
    }

    await userEvent.click(
      within(reading).getByRole("button", {
        name: m.action_grant_revoke_yes({ offer: revokeOffer }),
      }),
    );
    expect(onask).toHaveBeenCalledWith({
      doing: "credentials-revoke",
      plugin: "comic-shelf",
      credential: "komga.api_key",
      offer: revokeOffer,
    });
  });

  it("puts the reading away without ending anything", async () => {
    const ondrop = vi.fn();
    drawn({ ...revoker, work: [revokeRead], ondrop });

    await userEvent.click(
      within(asked()).getByRole("button", { name: m.action_leave_as_is() }),
    );
    expect(ondrop).toHaveBeenCalledWith(revokeRead.id);
  });

  it("leaves putting a record away to whatever it is handed, holding no record of its own", async () => {
    drawn({ ...revoker, work: [revokeMade] });

    await userEvent.click(
      within(asked()).getByRole("button", { name: m.action_hide_record() }),
    );
    expect(
      within(asked()).getByText(m.doing_revoke_grant_title()),
    ).toBeVisible();
  });

  it("says what ending the grant came to, and puts the record away", async () => {
    const ondrop = vi.fn();
    drawn({ ...revoker, work: [revokeMade], ondrop });

    expect(
      within(asked()).queryByRole("region", {
        name: m.credential_revoke_title(),
      }),
    ).toBeNull();
    for (const line of revokedLines(revokedGrant)) {
      expect(within(asked()).getByText(line)).toBeVisible();
    }

    await userEvent.click(
      within(asked()).getByRole("button", { name: m.action_hide_record() }),
    );
    expect(ondrop).toHaveBeenCalledWith(revokeMade.id);
  });
});

/** The settings screen, with the internal certificate listed and its asking handed this. */
function certifiedDrawn(given: Revoker): void {
  render(Settings, {
    quality: undefined,
    freshness: answered,
    credentials: { ok: true, value: certified },
    revoker: given,
  });
}

describe("replacing the internal certificate, on the settings screen", () => {
  it("offers it beside the internal certificate alone, and reads it before anything is replaced", async () => {
    const onask = vi.fn();
    certifiedDrawn({ ...revoker, onask });

    expect(
      screen.getAllByRole("button", { name: m.action_certificate_replace() }),
    ).toHaveLength(1);
    await press(m.action_certificate_replace());
    expect(onask).toHaveBeenCalledWith({
      doing: "internal-certificate-replace",
    });
  });

  it("offers nothing where the stack lists no internal certificate", () => {
    drawn(revoker);
    expect(
      screen.queryByRole("button", { name: m.action_certificate_replace() }),
    ).toBeNull();
  });

  it("silences the control while something is being asked", () => {
    certifiedDrawn({ ...revoker, busy: true });
    expect(
      screen.getByRole("button", { name: m.action_certificate_replace() }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("draws the reading, labelled as nothing replaced yet, above a yes naming it", async () => {
    const onask = vi.fn();
    certifiedDrawn({ ...revoker, work: [replaceRead], onask });

    const reading = within(asked()).getByRole("region", {
      name: m.credential_replace_title(),
    });
    expect(
      within(reading).getByText(
        m.credential_replace_prose({ offer: replaceOffer }),
      ),
    ).toBeVisible();
    for (const line of replaceLines(replacingCertificate)) {
      expect(within(reading).getByText(line)).toBeVisible();
    }

    await userEvent.click(
      within(reading).getByRole("button", {
        name: m.action_certificate_replace_yes({ offer: replaceOffer }),
      }),
    );
    expect(onask).toHaveBeenCalledWith({
      doing: "internal-certificate-replace",
      offer: replaceOffer,
    });
  });

  it("says what replacing it came to, with no reading left standing", () => {
    certifiedDrawn({ ...revoker, work: [replaceMade] });

    expect(
      within(asked()).queryByRole("region", {
        name: m.credential_replace_title(),
      }),
    ).toBeNull();
    expect(
      within(asked()).getByText(m.doing_replace_certificate_title()),
    ).toBeVisible();
    for (const line of revokedLines(replacedCertificate)) {
      expect(within(asked()).getByText(line)).toBeVisible();
    }
  });
});
