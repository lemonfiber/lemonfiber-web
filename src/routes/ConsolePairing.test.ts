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
  type Asked,
  type Says,
} from "./served";
import {
  material,
  reading,
  repaired,
  replaced,
  zeroesForm,
} from "../api/pairings";
import { inForce } from "../api/qualities";
import { drawn } from "../lib/qr";
import * as m from "../paraglide/messages.js";

/** The stream is never opened in these, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

/** The settings screen, against a stack that answers pairing as it is told. */
function opening(
  asked: Asked,
  pairing: readonly Says[],
  replacing: readonly Says[] = [],
): void {
  globalThis.history.replaceState(undefined, "", "/settings");
  const sending = stack(
    {
      acting: {
        "companion-pair": pairing,
        "companion-certificate": replacing,
      },
      becoming: [],
      reading: {
        "/api/quality": { status: 200, body: enveloped("quality", inForce) },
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

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.pairing_asked() });

describe("pairing a phone from the settings screen", () => {
  it("makes fresh material on the press, with the short form to check", async () => {
    const sent = fresh();
    opening(sent, [{ status: 200, body: enveloped("pairing", material) }]);
    await screen.findByText(m.action_pair());

    await userEvent.click(
      screen.getByRole("button", { name: m.action_pair() }),
    );

    expect(sent.posted).toStrictEqual([
      { at: "/api/actions/companion-pair", body: "{}" },
    ]);
    expect(
      await within(asked()).findByText(material.written),
    ).toBeInTheDocument();
    expect(within(asked()).getByText(zeroesForm)).toBeInTheDocument();
    expect(
      within(asked())
        .getByRole("img", { name: m.pairing_code_said() })
        .querySelector("path"),
    ).toHaveAttribute("d", drawn(material.written).path);
  });

  // lemonfiber makes material only while the web interface is served
  // encrypted, and says so. That is a refusal, in its words.
  it("says a refusal in lemonfiber's words", async () => {
    const plain =
      "Pairing needs the web interface served encrypted on your network.";
    opening(fresh(), [{ status: 409, body: plain }]);
    await screen.findByText(m.action_pair());

    await userEvent.click(
      screen.getByRole("button", { name: m.action_pair() }),
    );

    expect(await within(asked()).findByText(plain)).toBeInTheDocument();
    expect(within(asked()).getByText(m.eyebrow_refused())).toBeInTheDocument();
  });
});

describe("replacing the certificate phones pin from the settings screen", () => {
  it("reads it first, replaces it on a yes with the password, and draws the new code", async () => {
    const sent = fresh();
    opening(
      sent,
      [],
      [
        { status: 200, body: enveloped("certificate", reading) },
        { status: 200, body: enveloped("certificate", replaced) },
      ],
    );
    await screen.findByText(m.action_certificate());

    await userEvent.click(
      screen.getByRole("button", { name: m.action_certificate() }),
    );
    const yes = m.action_certificate_replace_yes({ offer: "c2d3b1eb" });
    await userEvent.type(
      await within(asked()).findByLabelText(m.keys_password()),
      "correct horse battery",
    );
    await userEvent.click(screen.getByRole("button", { name: yes }));

    expect(sent.posted).toStrictEqual([
      { at: "/api/actions/companion-certificate", body: "{}" },
      {
        at: "/api/actions/companion-certificate",
        body: JSON.stringify({
          offer: "c2d3b1eb",
          password: "correct horse battery",
        }),
      },
    ]);
    expect(
      await within(asked()).findByText(repaired.written),
    ).toBeInTheDocument();
    expect(
      within(asked())
        .getByRole("img", { name: m.pairing_code_said() })
        .querySelector("path"),
    ).toHaveAttribute("d", drawn(repaired.written).path);
  });

  // The certificate changed since the reading: a refusal, in its words.
  it("says a refused yes in lemonfiber's words, and keeps the older code", async () => {
    const moved = "The certificate changed since that reading. Read it again.";
    opening(
      fresh(),
      [{ status: 200, body: enveloped("pairing", material) }],
      [
        { status: 200, body: enveloped("certificate", reading) },
        { status: 409, body: moved },
      ],
    );
    await screen.findByText(m.action_pair());
    await userEvent.click(
      screen.getByRole("button", { name: m.action_pair() }),
    );
    await within(asked()).findByText(material.written);

    await userEvent.click(
      screen.getByRole("button", { name: m.action_certificate() }),
    );
    await userEvent.type(
      await within(asked()).findByLabelText(m.keys_password()),
      "correct horse battery",
    );
    await userEvent.click(
      screen.getByRole("button", {
        name: m.action_certificate_replace_yes({ offer: "c2d3b1eb" }),
      }),
    );

    expect(await within(asked()).findByText(moved)).toBeInTheDocument();
    expect(within(asked()).getByText(material.written)).toBeInTheDocument();
    expect(within(asked()).getByText(zeroesForm)).toBeInTheDocument();
  });
});
