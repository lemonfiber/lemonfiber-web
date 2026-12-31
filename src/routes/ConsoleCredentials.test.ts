import { render, screen, within } from "@testing-library/svelte";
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
import {
  certified,
  giveOffer,
  givenGrant,
  inventory,
  komgaGrant,
  replacedCertificate,
  replaceOffer,
  revokedGrant,
  revokeOffer,
  waiting,
  waitingGrant,
  webPassword,
  wouldGive,
  wouldReplace,
  wouldRevoke,
} from "../api/credentials";
import type { Inventory } from "../lib/credentials";
import * as m from "../paraglide/messages.js";

/** Where the settings screen reads the credentials. */
const credentials = "/api/credentials";

/** The stream is never opened in these, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

describe("the credentials, from the settings screen", () => {
  it("is read on the way in, with the other settings", async () => {
    globalThis.history.replaceState(undefined, "", "/settings");
    const sent = fresh();
    const sending = stack(
      {
        acting: {},
        becoming: [],
        reading: {
          [credentials]: {
            status: 200,
            body: enveloped("credentials", inventory),
          },
        },
      },
      sent,
    );
    render(Console, {
      reaching: { at: here, token: key, sending, fetching: silent },
      onrefused: vi.fn(),
      pausing: () => Promise.resolve(),
    });

    const panel = await screen.findByRole("region", {
      name: m.panel_credentials(),
    });
    expect(
      await within(panel).findByRole("heading", { name: webPassword.name }),
    ).toBeVisible();
    expect(times(sent, credentials)).toBe(1);
  });
});

/** The settings screen, against a stack whose revokes answer as told. */
function revoking(
  asked: Asked,
  acting: Partial<Record<string, readonly Says[]>>,
  held: Inventory = inventory,
): void {
  globalThis.history.replaceState(undefined, "", "/settings");
  const sending = stack(
    {
      acting,
      becoming: [],
      reading: {
        [credentials]: {
          status: 200,
          body: enveloped("credentials", held),
        },
      },
    },
    asked,
  );
  render(Console, {
    reaching: { at: here, token: key, sending, fetching: silent },
    onrefused: vi.fn(),
    pausing: () => Promise.resolve(),
  });
}

describe("ending a grant, from the settings screen", () => {
  it("reads the revoke first, ends the grant on a yes naming the reading, and reads the credentials again", async () => {
    const sent = fresh();
    revoking(sent, {
      "credentials-revoke": [
        { status: 200, body: enveloped("credentials", wouldRevoke) },
        { status: 200, body: enveloped("credentials", revokedGrant) },
      ],
    });

    await userEvent.click(
      await screen.findByRole("button", {
        name: m.action_grant_revoke({
          plugin: komgaGrant.plugin,
          credential: komgaGrant.credential,
        }),
      }),
    );
    const asked = screen.getByRole("status", {
      name: m.credential_readings_asked(),
    });
    await userEvent.click(
      await within(asked).findByRole("button", {
        name: m.action_grant_revoke_yes({ offer: revokeOffer }),
      }),
    );
    expect(
      await within(asked).findByText(
        m.came_grant_ended({
          plugin: komgaGrant.plugin,
          carried: m.grant_carries({
            credential: komgaGrant.credential,
            of: "komga",
          }),
        }),
      ),
    ).toBeInTheDocument();
    expect(sent.posted).toStrictEqual([
      {
        at: "/api/actions/credentials-revoke",
        body: JSON.stringify({
          plugin: "comic-shelf",
          credential: "komga.api_key",
        }),
      },
      {
        at: "/api/actions/credentials-revoke",
        body: JSON.stringify({
          plugin: "comic-shelf",
          credential: "komga.api_key",
          offer: revokeOffer,
        }),
      },
    ]);
    expect(times(sent, credentials)).toBe(2);
  });

  it("says a refused revoke in lemonfiber's words", async () => {
    const none = "comic-shelf holds no grant of komga.api_key.";
    revoking(fresh(), {
      "credentials-revoke": [{ status: 404, body: none }],
    });

    await userEvent.click(
      await screen.findByRole("button", {
        name: m.action_grant_revoke({
          plugin: komgaGrant.plugin,
          credential: komgaGrant.credential,
        }),
      }),
    );
    const asked = screen.getByRole("status", {
      name: m.credential_readings_asked(),
    });
    expect(await within(asked).findByText(none)).toBeInTheDocument();
  });
});

describe("replacing the internal certificate, from the settings screen", () => {
  it("reads the replacement first, replaces it on a yes naming the reading, and reads the credentials again", async () => {
    const sent = fresh();
    revoking(
      sent,
      {
        "internal-certificate-replace": [
          { status: 200, body: enveloped("credentials", wouldReplace) },
          { status: 200, body: enveloped("credentials", replacedCertificate) },
        ],
      },
      certified,
    );

    await userEvent.click(
      await screen.findByRole("button", {
        name: m.action_certificate_replace(),
      }),
    );
    const asked = screen.getByRole("status", {
      name: m.credential_readings_asked(),
    });
    await userEvent.click(
      await within(asked).findByRole("button", {
        name: m.action_certificate_replace_yes({ offer: replaceOffer }),
      }),
    );
    expect(
      await within(asked).findByText(m.came_certificate_replaced()),
    ).toBeInTheDocument();
    expect(sent.posted).toStrictEqual([
      {
        at: "/api/actions/internal-certificate-replace",
        body: JSON.stringify({}),
      },
      {
        at: "/api/actions/internal-certificate-replace",
        body: JSON.stringify({ offer: replaceOffer }),
      },
    ]);
    expect(times(sent, credentials)).toBe(2);
  });

  it("says a refused replacement in lemonfiber's words", async () => {
    const moved =
      "The certificate in force changed since it was read, so nothing was replaced.";
    revoking(
      fresh(),
      { "internal-certificate-replace": [{ status: 409, body: moved }] },
      certified,
    );

    await userEvent.click(
      await screen.findByRole("button", {
        name: m.action_certificate_replace(),
      }),
    );
    const asked = screen.getByRole("status", {
      name: m.credential_readings_asked(),
    });
    expect(await within(asked).findByText(moved)).toBeInTheDocument();
  });
});

describe("granting a credential that waits, from the settings screen", () => {
  it("reads the grant first as nothing given yet, gives it on a yes naming the reading, and reads the credentials again", async () => {
    const sent = fresh();
    revoking(
      sent,
      {
        "credentials-grant": [
          { status: 200, body: enveloped("credentials", wouldGive) },
          { status: 200, body: enveloped("credentials", givenGrant) },
        ],
      },
      waiting,
    );

    await userEvent.click(
      await screen.findByRole("button", {
        name: m.action_grant_give({
          plugin: waitingGrant.plugin,
          credential: waitingGrant.credential,
        }),
      }),
    );
    const asked = screen.getByRole("status", {
      name: m.credential_readings_asked(),
    });
    expect(
      await within(asked).findByText(
        m.credential_grant_prose({ offer: giveOffer }),
      ),
    ).toBeInTheDocument();
    await userEvent.click(
      await within(asked).findByRole("button", {
        name: m.action_grant_give_yes({ offer: giveOffer }),
      }),
    );
    expect(
      await within(asked).findByText(
        m.came_grant_given({
          plugin: waitingGrant.plugin,
          carried: m.grant_carries({
            credential: waitingGrant.credential,
            of: "qbittorrent",
          }),
        }),
      ),
    ).toBeInTheDocument();
    expect(sent.posted).toStrictEqual([
      {
        at: "/api/actions/credentials-grant",
        body: JSON.stringify({
          plugin: "comic-shelf",
          credential: "qbittorrent.password",
        }),
      },
      {
        at: "/api/actions/credentials-grant",
        body: JSON.stringify({
          plugin: "comic-shelf",
          credential: "qbittorrent.password",
          offer: giveOffer,
        }),
      },
    ]);
    expect(times(sent, credentials)).toBe(2);
  });
});

describe("a grant that stands in a way this page has no word for", () => {
  it("is said as that, with neither granting nor ending it offered", async () => {
    const lent = { ...komgaGrant, state: "lent" as "granted" };
    revoking(fresh(), {}, { ...inventory, grants: [lent] });

    const panel = await screen.findByRole("region", {
      name: m.panel_credentials(),
    });
    expect(
      await within(panel).findByText(/how that stands is something/),
    ).toBeVisible();
    expect(within(panel).getByText(m.act_unrecognised())).toBeVisible();
    const named = { plugin: lent.plugin, credential: lent.credential };
    for (const act of [
      m.action_grant_give(named),
      m.action_grant_revoke(named),
    ]) {
      expect(within(panel).queryByRole("button", { name: act })).toBeNull();
    }
  });
});
