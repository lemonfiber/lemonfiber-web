import { screen, waitFor } from "@testing-library/svelte";
import { beforeEach, describe, expect, it } from "vitest";
import { chosenForm, declared } from "./fixture";
import { unansweredReport as unanswered } from "./installs";
import { wordOfDoing } from "../lib/work";
import * as m from "../paraglide/messages.js";
import { enveloped } from "./served";
import {
  console_,
  type Sent,
  accepted,
  acting,
  press,
  choose,
} from "./Console.testing";

/** What asking about the start's work answers once it is done. */
const startCame = { status: 200, body: enveloped("lifecycle", unanswered) };

/** A switch rehearsed that would install the same part, under an offer. */
const switchCame = {
  status: 200,
  body: enveloped("lifecycle", {
    ...unanswered,
    action: "switch",
    plan: { ...unanswered.plan, forms: [chosenForm] },
    rehearsed: true,
    offer: "switch:plex",
    switched: { kept: [], started: ["plex"], stopped: [] },
  }),
};

describe("a part this build installs, offered at a start or a switch", () => {
  beforeEach(() => {
    globalThis.history.replaceState(undefined, "", "/");
  });

  it("asks each approval apart from the offer, and the yes answers the start with them", async () => {
    const sent: Sent = { bodies: [], redeemed: [], named: [] };
    console_({ sending: acting(accepted, sent, [startCame]) });

    await press(wordOfDoing("up", false));
    expect(
      await screen.findByText(m.offline_start_title()),
    ).toBeInTheDocument();
    expect(
      screen.getByText(m.offline_install({ plugin: "plex" })),
    ).toBeInTheDocument();
    expect(
      screen.getByText(m.offline_given({ given: 0, asked: 1 })),
    ).toBeInTheDocument();
    const yes = screen.getByRole("button", { name: m.action_install_start() });
    expect(yes).toHaveAttribute("aria-disabled", "true");

    await press(m.plug_approve({ approval: "render@plex" }));
    expect(
      screen.getByText(m.offline_given({ given: 1, asked: 1 })),
    ).toBeInTheDocument();
    await press(m.action_install_start());
    await waitFor(() => {
      expect(sent.bodies).toStrictEqual([
        JSON.stringify({ forms: [] }),
        JSON.stringify({
          forms: [],
          offer: "up:plex",
          approved: ["render@plex"],
        }),
      ]);
    });
  });

  it("takes an approval back, and leaves the start unanswered where it is left", async () => {
    const sent: Sent = { bodies: [], redeemed: [], named: [] };
    console_({ sending: acting(accepted, sent, [startCame]) });

    await press(wordOfDoing("up", false));
    await screen.findByText(m.offline_start_title());
    await press(m.plug_approve({ approval: "render@plex" }));
    await press(m.plug_approve({ approval: "render@plex" }));
    expect(
      screen.getByText(m.offline_given({ given: 0, asked: 1 })),
    ).toBeInTheDocument();

    await press(m.action_leave_as_is());
    expect(screen.queryByText(m.offline_start_title())).toBeNull();
    expect(sent.bodies).toStrictEqual([JSON.stringify({ forms: [] })]);
  });

  it("names the part a switch installs, and its yes carries each approval", async () => {
    const sent: Sent = { bodies: [], redeemed: [], named: [] };
    console_({ sending: acting(accepted, sent, [switchCame]) });
    await screen.findByText(declared[0]?.description ?? "");

    await choose(chosenForm);
    await press(wordOfDoing("switch", true));
    expect(
      await screen.findByText(m.offline_install({ plugin: "plex" })),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: m.action_switch_these() }),
    ).toHaveAttribute("aria-disabled", "true");

    await press(m.plug_approve({ approval: "render@plex" }));
    await press(m.action_switch_these());
    await waitFor(() => {
      expect(sent.bodies).toStrictEqual([
        JSON.stringify({ forms: [chosenForm], dry_run: true }),
        JSON.stringify({
          forms: [chosenForm],
          offer: "switch:plex",
          approved: ["render@plex"],
        }),
      ]);
    });
  });

  it("offers no approval of a shape it has no word for, and holds back the start's yes", async () => {
    const sent: Sent = { bodies: [], redeemed: [], named: [] };
    const newer = {
      status: 200,
      body: enveloped("lifecycle", {
        ...unanswered,
        installing: (unanswered.installing ?? []).map((one) => ({
          ...one,
          taking: (one.taking ?? []).map((taking) => ({
            ...taking,
            shape: "raw-disk" as typeof taking.shape,
          })),
        })),
      }),
    };
    console_({ sending: acting(accepted, sent, [newer]) });

    await press(wordOfDoing("up", false));
    expect(await screen.findByText(m.act_unrecognised())).toBeVisible();
    expect(
      screen.queryByRole("button", {
        name: m.plug_approve({ approval: "render@plex" }),
      }),
    ).toBeNull();
    expect(
      screen.getByText(m.offline_given({ given: 0, asked: 1 })),
    ).toBeVisible();
    await press(m.action_install_start());
    expect(sent.bodies).toHaveLength(1);
  });
});
