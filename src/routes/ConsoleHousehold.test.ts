import { render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { Fetching } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import Console from "./Console.svelte";
import { household } from "./house";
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
  offered,
  reissued,
  wouldOffer,
  wouldReissue,
} from "../api/invitations";
import { departureOffer, removedKit, wouldRemove } from "../api/departures";
import { nameOfRequest } from "../lib/standing";
import * as m from "../paraglide/messages.js";

/** Where the requests screen reads the household. */
const requests = "/api/requests";

/** The stream is never opened in these, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

/** The requests screen, against a stack whose household actions answer as told. */
function running(
  asked: Asked,
  acting: Partial<Record<string, readonly Says[]>> = {},
): void {
  globalThis.history.replaceState(undefined, "", "/requests");
  const sending = stack(
    {
      acting,
      becoming: [],
      reading: {
        [requests]: { status: 200, body: enveloped("household", household) },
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

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.tending_asked() });

/** The one request Kit is waiting on the operator for. */
const waiting = household.members[1]?.requests[0];
const title = waiting === undefined ? "missing" : nameOfRequest(waiting);

describe("running the household from the requests screen", () => {
  it("reads what the house asked for on the way in", async () => {
    const sent = fresh();
    running(sent);

    expect(
      await screen.findByText(m.action_reissue({ name: "Kit" })),
    ).toBeInTheDocument();
    expect(times(sent, requests)).toBe(1);
  });

  it("reads what an offer would make first, makes it on a yes, and reads the house again", async () => {
    const sent = fresh();
    running(sent, {
      invite: [
        { status: 200, body: enveloped("invitation", wouldOffer) },
        { status: 200, body: enveloped("invitation", offered) },
      ],
    });
    await screen.findByText(m.action_invite_open());

    await press(m.action_invite_open());
    await userEvent.type(screen.getByLabelText(m.invite_name()), "Sam");
    await userEvent.type(screen.getByLabelText(m.invite_age()), "12");
    await press(m.action_invite_read());
    await within(asked()).findByText(m.invite_offer_title({ name: "Sam" }));
    expect(times(sent, requests)).toBe(1);
    await press(m.action_invite_yes({ name: "Sam" }));

    expect(sent.posted).toStrictEqual([
      {
        at: "/api/actions/invite",
        body: JSON.stringify({ name: "Sam", age_limit: 12, unrated: "block" }),
      },
      {
        at: "/api/actions/invite",
        body: JSON.stringify({
          name: "Sam",
          age_limit: 12,
          unrated: "block",
          confirm: true,
        }),
      },
    ]);
    expect(
      await within(asked()).findByText(m.came_invite_made({ name: "Sam" })),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(m.invite_offer_title({ name: "Sam" })),
    ).toBeNull();
    await waitFor(() => {
      expect(times(sent, requests)).toBe(2);
    });
  });

  it("reads what a lost device signs out, gives the new way in on the yes, and reads the house again", async () => {
    const sent = fresh();
    running(sent, {
      reissue: [
        { status: 200, body: enveloped("invitation", wouldReissue) },
        { status: 200, body: enveloped("invitation", reissued) },
      ],
    });
    await screen.findByText(m.action_reissue({ name: "Kit" }));

    await press(m.action_reissue({ name: "Kit" }));
    await press(m.renew_lost());
    await press(m.action_renew_read());
    await within(asked()).findByText(m.renewal_title({ name: "Kit" }));
    expect(times(sent, requests)).toBe(1);
    await press(m.action_renew_yes());

    expect(sent.posted).toStrictEqual([
      {
        at: "/api/actions/reissue",
        body: JSON.stringify({ name: "Kit", lost: true }),
      },
      {
        at: "/api/actions/reissue",
        body: JSON.stringify({ name: "Kit", lost: true, confirm: true }),
      },
    ]);
    expect(
      await within(asked()).findByText(m.came_invite_reset({ name: "Kit" })),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(times(sent, requests)).toBe(2);
    });
  });

  it("reads the house again where a new way in was refused, which may have changed it", async () => {
    const sent = fresh();
    running(sent, {
      reissue: [{ status: 409, body: "Kit's account is switched off." }],
    });
    await screen.findByText(m.action_reissue({ name: "Kit" }));
    await press(m.action_reissue({ name: "Kit" }));
    await press(m.action_renew_yes());
    await within(asked()).findByText("Kit's account is switched off.");
    await waitFor(() => {
      expect(times(sent, requests)).toBe(2);
    });
  });

  it("lets a request through, and reads the house again", async () => {
    const sent = fresh();
    running(sent, {
      "household-approve": [
        { status: 200, body: enveloped("household", household) },
      ],
    });
    await screen.findByText(m.action_approve({ title }));

    await press(m.action_approve({ title }));

    expect(sent.posted).toStrictEqual([
      {
        at: "/api/actions/household-approve",
        body: JSON.stringify({ request: "44" }),
      },
    ]);
    expect(
      await within(asked()).findByText(m.doing_approve_title()),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(times(sent, requests)).toBe(2);
    });
  });

  // A refusal is lemonfiber's own sentence, and reads as a refusal.
  it("says a refusal in lemonfiber's words", async () => {
    const decided = "Request 44 has already been decided.";
    running(fresh(), {
      "household-decline": [{ status: 409, body: decided }],
    });
    await screen.findByText(m.action_decline_open({ title }));

    await press(m.action_decline_open({ title }));
    await userEvent.type(
      screen.getByLabelText(m.decline_reason({ title })),
      "We have it on disc.",
    );
    await press(m.action_decline_yes());

    expect(await within(asked()).findByText(decided)).toBeInTheDocument();
    expect(within(asked()).getByText(m.eyebrow_refused())).toBeInTheDocument();
  });
});

describe("taking somebody out of the household", () => {
  it("reads what it would cost first, removes on a yes under that reading, and reads the house again", async () => {
    const sent = fresh();
    running(sent, {
      remove: [
        { status: 200, body: enveloped("removal", wouldRemove) },
        { status: 200, body: enveloped("removal", removedKit) },
      ],
    });
    await screen.findByText(m.action_remove_member({ name: "Kit" }));

    await press(m.action_remove_member({ name: "Kit" }));
    await within(asked()).findByText(m.departure_title({ name: "Kit" }));
    expect(
      within(asked()).getByText(wouldRemove["watch-history"]),
    ).toBeInTheDocument();
    expect(times(sent, requests)).toBe(1);
    await press(m.action_remove_member_yes({ offer: departureOffer }));

    expect(sent.posted).toStrictEqual([
      { at: "/api/actions/remove", body: JSON.stringify({ name: "Kit" }) },
      {
        at: "/api/actions/remove",
        body: JSON.stringify({ name: "Kit", offer: departureOffer }),
      },
    ]);
    expect(
      await within(asked()).findByText(m.came_remove_both({ name: "Kit" })),
    ).toBeInTheDocument();
    expect(screen.queryByText(m.departure_title({ name: "Kit" }))).toBeNull();
    await waitFor(() => {
      expect(times(sent, requests)).toBe(2);
    });
  });

  it("says a refused removal in lemonfiber's words", async () => {
    const moved =
      "That removal was agreed to against a different reading of what removing Kit costs";
    running(fresh(), { remove: [{ status: 409, body: moved }] });
    await screen.findByText(m.action_remove_member({ name: "Kit" }));

    await press(m.action_remove_member({ name: "Kit" }));

    expect(await within(asked()).findByText(moved)).toBeInTheDocument();
    expect(within(asked()).getByText(m.eyebrow_refused())).toBeInTheDocument();
  });
});
