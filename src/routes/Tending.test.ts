import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Requests from "./Requests.svelte";
import { household } from "./house";
import {
  appLessOffer,
  codedOffer,
  handedKit,
  joinableOffer,
  madeOffer,
  readOffer,
  readRenewal,
  tender,
} from "./tended";
import { claimAt, joinAt, linkAt, noJoin, typedCode } from "../api/invitations";
import { servedAt as handedAt } from "../api/handoffs";
import { drawn } from "../lib/qr";
import type { Freshness } from "../lib/freshness";
import { labelOfPolicy } from "../lib/household";
import { nameOfRequest } from "../lib/standing";
import type { Tender } from "../lib/tending";
import * as m from "../paraglide/messages.js";

const answered: Freshness = { kind: "answered", secondsAgo: 4 };

/** The requests screen, with the household run from it. */
function tending(over: Partial<Tender> = {}): void {
  render(Requests, {
    household: { ok: true, value: household },
    freshness: answered,
    tender: { ...tender, ...over },
  });
}

const panel = (): HTMLElement =>
  screen.getByRole("region", { name: m.panel_tending() });

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.tending_asked() });

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

const button = (label: string): HTMLElement =>
  screen.getByRole("button", { name: label });

async function typeInto(label: string, text: string): Promise<void> {
  const box = screen.getByLabelText(label);
  await userEvent.clear(box);
  await userEvent.type(box, text);
}

describe("running the household", () => {
  it("is not drawn where nothing answers it", () => {
    render(Requests, {
      household: { ok: true, value: household },
      freshness: answered,
    });
    expect(
      screen.queryByRole("region", { name: m.panel_tending() }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: m.action_reissue({ name: "Kit" }) }),
    ).toBeNull();
  });

  it("offers no invitation where the media server signs people in itself, and says where", () => {
    const itself = {
      said: "Plex signs people in with an account made there.",
      address: claimAt,
    };
    render(Requests, {
      household: { ok: true, value: { ...household, signs_in_itself: itself } },
      freshness: answered,
      tender,
    });

    expect(within(panel()).getByText(itself.said)).toBeVisible();
    expect(
      within(panel()).getByRole("link", { name: m.tending_itself_open() }),
    ).toHaveAttribute("href", itself.address);
    expect(
      within(panel()).getByRole("img", { name: m.tending_itself_code() }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: m.action_invite_open() }),
    ).toBeNull();
    expect(button(m.action_limits_house())).toBeVisible();
  });

  it("gives no address where this machine has none people could arrive at", () => {
    const itself = { said: "Plex signs people in itself.", address: null };
    render(Requests, {
      household: { ok: true, value: { ...household, signs_in_itself: itself } },
      freshness: answered,
      tender,
    });
    expect(within(panel()).getByText(itself.said)).toBeVisible();
    expect(within(panel()).queryByRole("link")).toBeNull();
  });

  it("stands first on the requests screen", () => {
    tending();
    expect(screen.getAllByRole("region").at(0)).toBe(panel());
  });

  it("is silenced while a request is in flight", () => {
    tending({ busy: true });
    expect(button(m.action_invite_open())).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("presses to nothing where nothing answers the controls", async () => {
    tending({ work: [madeOffer] });
    await press(m.action_hide_record());
    expect(within(asked()).getByText(m.doing_invite_title())).toBeVisible();
  });
});

describe("offering somebody an account", () => {
  it("reads what the offer would make first, with the limit typed", async () => {
    const onask = vi.fn();
    tending({ onask });

    await press(m.action_invite_open());
    await typeInto(m.invite_name(), " Sam ");
    await typeInto(m.invite_age(), "12");
    await press(m.action_invite_read());

    expect(onask).toHaveBeenCalledWith({
      doing: "invite",
      name: "Sam",
      terms: { ageLimit: 12, holdUnrated: true },
      withCode: false,
    });
    expect(asked()).toHaveFocus();
    expect(screen.queryByLabelText(m.invite_name())).toBeNull();
  });

  it("asks about what has no rating only where there is a limit", async () => {
    const onask = vi.fn();
    tending({ onask });
    await press(m.action_invite_open());
    await typeInto(m.invite_name(), "Sam");
    expect(
      screen.queryByRole("button", { name: m.invite_unrated() }),
    ).toBeNull();

    await typeInto(m.invite_age(), "15");
    await press(m.invite_unrated());
    await press(m.action_invite_read());

    expect(onask).toHaveBeenCalledWith({
      doing: "invite",
      name: "Sam",
      terms: { ageLimit: 15, holdUnrated: false },
      withCode: false,
    });
  });

  it("offers with no limit where no age is typed", async () => {
    const onask = vi.fn();
    tending({ onask });
    await press(m.action_invite_open());
    await typeInto(m.invite_name(), "Sam");
    await press(m.action_invite_read());

    expect(onask).toHaveBeenCalledWith({
      doing: "invite",
      name: "Sam",
      terms: { ageLimit: undefined, holdUnrated: true },
      withCode: false,
    });
  });

  // An age lemonfiber would refuse for a reason already on the screen is not
  // sent, and the line under the box says what an age is.
  it("sends nothing while the age typed is not one, or nobody is named", async () => {
    const onask = vi.fn();
    tending({ onask });
    await press(m.action_invite_open());
    expect(button(m.action_invite_read())).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await typeInto(m.invite_name(), "Sam");
    await typeInto(m.invite_age(), "twelve");

    expect(button(m.action_invite_read())).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(within(panel()).getByText(m.invite_age_unread())).toBeVisible();
    expect(onask).not.toHaveBeenCalled();
  });

  it("puts the form away when it is left", async () => {
    tending();
    await press(m.action_invite_open());
    await press(m.action_leave_as_is());
    expect(screen.queryByLabelText(m.invite_name())).toBeNull();
  });

  // The yes is the offer that was read, on the terms it was read on.
  it("makes the offer read on a yes under it", async () => {
    const onask = vi.fn();
    tending({ work: [readOffer], onask });

    expect(
      within(asked()).getByRole("heading", {
        name: m.invite_offer_title({ name: "Sam" }),
      }),
    ).toBeVisible();
    await press(m.action_invite_yes({ name: "Sam" }));

    expect(onask).toHaveBeenCalledWith({
      doing: "invite",
      name: "Sam",
      terms: { ageLimit: 12, holdUnrated: true },
      withCode: false,
      confirm: true,
    });
    expect(asked()).toHaveFocus();
  });

  it("puts the offer read away when it is left as it is", async () => {
    const ondrop = vi.fn();
    tending({ work: [readOffer], ondrop });

    await press(m.action_leave_as_is());

    expect(ondrop).toHaveBeenCalledWith(readOffer.id);
  });

  it("keeps a record of what the offer came to", async () => {
    const ondrop = vi.fn();
    tending({ work: [madeOffer], ondrop });

    expect(
      within(asked()).getByText(m.came_invite_made({ name: "Sam" })),
    ).toBeVisible();
    await press(m.action_hide_record());

    expect(ondrop).toHaveBeenCalledWith(madeOffer.id);
    expect(asked()).toHaveFocus();
  });

  it("gives each link and address to pass on whole, with the code that carries it", () => {
    tending({ work: [joinableOffer] });

    for (const [text, head, scanned] of [
      [joinAt, m.pass_app(), m.pass_app_code()],
      [linkAt, m.pass_link(), m.pass_link_code()],
      [claimAt, m.pass_address(), m.pass_address_code()],
    ] as const) {
      const passed = within(
        within(asked()).getByRole("region", { name: head }),
      );
      expect(passed.getByText(text)).toBeVisible();
      expect(
        passed.getByRole("img", { name: scanned }).querySelector("path"),
      ).toHaveAttribute("d", drawn(text).path);
    }
    expect(
      within(asked()).queryByRole("region", { name: m.pass_code() }),
    ).toBeNull();
  });

  it("shows a one-time code as letters, and never as a code to scan", () => {
    tending({ work: [codedOffer] });
    const code = within(
      within(asked()).getByRole("region", { name: m.pass_code() }),
    );
    expect(code.getByText(typedCode)).toBeVisible();
    expect(code.queryByRole("img")).toBeNull();
  });

  it("gives the reason alone where there is no app link", () => {
    tending({ work: [appLessOffer] });
    const app = within(
      within(asked()).getByRole("region", { name: m.pass_app() }),
    );
    expect(app.getByText(noJoin)).toBeVisible();
    expect(app.queryByRole("img")).toBeNull();
  });

  it("asks for a one-time code only where that is chosen", async () => {
    const onask = vi.fn();
    tending({ onask });
    await press(m.action_invite_open());
    await typeInto(m.invite_name(), "Sam");
    expect(button(m.with_code())).toHaveAttribute("aria-pressed", "false");
    await press(m.with_code());
    await press(m.action_invite_read());
    expect(onask).toHaveBeenCalledWith({
      doing: "invite",
      name: "Sam",
      terms: { ageLimit: undefined, holdUnrated: true },
      withCode: true,
    });
  });

  it("draws the address a hand-off points at as a code on its record", () => {
    tending({ work: [handedKit] });

    expect(
      within(asked())
        .getByRole("img", { name: m.handoff_address_said() })
        .querySelector("path"),
    ).toHaveAttribute("d", drawn(handedAt).path);
  });
});

describe("saying what the house may ask for", () => {
  it("starts from the policy in force, and asks for a limit only where it limits", async () => {
    const onask = vi.fn();
    tending({ onask });
    await press(m.action_limits_house());
    const policies = screen.getByRole("radiogroup", {
      name: m.limits_policy_house(),
    });
    expect(
      within(policies).getByRole("radio", {
        name: labelOfPolicy("everything-waits"),
      }),
    ).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByLabelText(m.limits_requests())).toBeNull();

    await userEvent.click(
      within(policies).getByRole("radio", {
        name: labelOfPolicy("within-a-limit"),
      }),
    );
    await typeInto(m.limits_requests(), "5");
    await typeInto(m.limits_days(), "30");
    await press(m.action_limits_keep());

    expect(onask).toHaveBeenCalledWith({
      doing: "household-allow",
      limits: {
        name: undefined,
        policy: "within-a-limit",
        quota: { requests: 5, days: 30 },
      },
    });
    expect(asked()).toHaveFocus();
  });

  it("sends a policy alone where no limit is typed", async () => {
    const onask = vi.fn();
    tending({ onask });
    await press(m.action_limits_house());
    await userEvent.click(
      screen.getByRole("radio", { name: labelOfPolicy("trusted") }),
    );
    await press(m.action_limits_keep());

    expect(onask).toHaveBeenCalledWith({
      doing: "household-allow",
      limits: { name: undefined, policy: "trusted", quota: undefined },
    });
  });

  // Half a limit is refused by lemonfiber, so it is not sent.
  it("sends nothing while only half a limit is typed", async () => {
    const onask = vi.fn();
    tending({ onask });
    await press(m.action_limits_house());
    await userEvent.click(
      screen.getByRole("radio", { name: labelOfPolicy("within-a-limit") }),
    );
    expect(within(panel()).getByText(m.limits_hint())).toBeVisible();
    await typeInto(m.limits_requests(), "5");

    expect(button(m.action_limits_keep())).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(within(panel()).getByText(m.limits_unread())).toBeVisible();
    expect(onask).not.toHaveBeenCalled();
  });

  it("puts the form away when it is left", async () => {
    tending();
    await press(m.action_limits_house());
    await press(m.action_leave_as_is());
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });
});

describe("what waits on the operator, for each person", () => {
  const [, kit] = household.members;
  const waiting = kit?.requests.find(
    (request) => request.state === "waiting-for-approval",
  );
  const title = waiting === undefined ? "missing" : nameOfRequest(waiting);

  it("lets a request waiting on the operator through", async () => {
    const onask = vi.fn();
    tending({ onask });

    await press(m.action_approve({ title }));

    expect(onask).toHaveBeenCalledWith({
      doing: "household-approve",
      request: "44",
      title,
    });
  });

  it("offers no ruling on a request that is not waiting", () => {
    tending();
    expect(
      screen.queryByRole("button", {
        name: m.action_approve({ title: "Andor" }),
      }),
    ).toBeNull();
  });

  // A refusal owes the person who asked a sentence, so none goes without one.
  it("turns a request down only with a reason, and sends it", async () => {
    const onask = vi.fn();
    tending({ onask });

    await press(m.action_decline_open({ title }));
    expect(button(m.action_decline_yes())).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await typeInto(m.decline_reason({ title }), " We have it on disc. ");
    await press(m.action_decline_yes());

    expect(onask).toHaveBeenCalledWith({
      doing: "household-decline",
      request: "44",
      title,
      reason: "We have it on disc.",
    });
    expect(screen.queryByLabelText(m.decline_reason({ title }))).toBeNull();
  });

  it("puts the reason away when it is left", async () => {
    tending();
    await press(m.action_decline_open({ title }));
    await press(m.action_leave_as_is());
    expect(screen.queryByLabelText(m.decline_reason({ title }))).toBeNull();
  });

  it("gives somebody a new way in from a form whose two choices start off", async () => {
    const onask = vi.fn();
    tending({ onask });

    await press(m.action_reissue({ name: "Kit" }));
    const form = screen.getByRole("group", {
      name: m.renew_title({ name: "Kit" }),
    });
    expect(within(form).getByText(m.renew_prose())).toBeVisible();
    expect(within(form).getByText(m.renew_lost_prose())).toBeVisible();
    for (const choice of [m.with_code(), m.renew_lost()]) {
      expect(button(choice)).toHaveAttribute("aria-pressed", "false");
    }
    expect(onask).not.toHaveBeenCalled();
    await press(m.action_renew_yes());

    expect(onask).toHaveBeenCalledExactlyOnceWith({
      doing: "reissue",
      name: "Kit",
      withCode: false,
      lost: false,
    });
    expect(
      screen.queryByRole("group", { name: m.renew_title({ name: "Kit" }) }),
    ).toBeNull();
  });

  it("reads what a lost device signs out before it is done", async () => {
    const onask = vi.fn();
    tending({ onask });

    await press(m.action_reissue({ name: "Kit" }));
    await press(m.with_code());
    await press(m.renew_lost());
    await press(m.action_renew_read());

    expect(onask).toHaveBeenCalledExactlyOnceWith({
      doing: "reissue",
      name: "Kit",
      withCode: true,
      lost: true,
    });
  });

  it("puts the form for a new way in away when it is left", async () => {
    const onask = vi.fn();
    tending({ onask });
    await press(m.action_reissue({ name: "Kit" }));
    await press(m.action_leave_as_is());
    expect(
      screen.queryByRole("group", { name: m.renew_title({ name: "Kit" }) }),
    ).toBeNull();
    expect(onask).not.toHaveBeenCalled();
  });

  it("gives the new way in read on a yes under it, or leaves it", async () => {
    const onask = vi.fn();
    const ondrop = vi.fn();
    tending({ work: [readRenewal], onask, ondrop });
    expect(
      within(asked()).getByRole("heading", {
        name: m.renewal_title({ name: "Kit" }),
      }),
    ).toBeVisible();
    await press(m.action_renew_yes());
    expect(onask).toHaveBeenCalledExactlyOnceWith({
      doing: "reissue",
      name: "Kit",
      withCode: false,
      lost: true,
      confirm: true,
    });
    expect(asked()).toHaveFocus();
    await press(m.action_leave_as_is());
    expect(ondrop).toHaveBeenCalledWith(readRenewal.id);
  });

  it("says how each person gets in, and offers a new way in once, beside one that ran out", async () => {
    const onask = vi.fn();
    const said = "Invited, and nobody got in yet.";
    const lapsed = {
      ...household,
      members: household.members.map((one) =>
        one.name === "Kit"
          ? {
              ...one,
              way_in: "invited" as const,
              way_said: said,
              link_until: 1_790_000_000,
            }
          : one,
      ),
    };
    vi.setSystemTime(1_790_000_001_000);
    render(Requests, {
      household: { ok: true, value: lapsed },
      freshness: answered,
      tender: { ...tender, onask },
    });
    vi.useRealTimers();

    const way = within(
      screen.getByRole("group", { name: m.getsin_title({ name: "Kit" }) }),
    );
    expect(way.getByText(said)).toBeVisible();
    await userEvent.click(
      way.getByRole("button", { name: m.action_reissue({ name: "Kit" }) }),
    );
    expect(
      screen.getByRole("group", { name: m.renew_title({ name: "Kit" }) }),
    ).toBeVisible();
    expect(
      within(
        screen.getByRole("group", { name: m.tended_controls({ name: "Kit" }) }),
      ).queryByRole("button", { name: m.action_reissue({ name: "Kit" }) }),
    ).toBeNull();
  });

  it("says what one person may ask for, from their own policy", async () => {
    const onask = vi.fn();
    tending({ onask });

    await press(m.action_limits_member({ name: "Kit" }));
    const policies = screen.getByRole("radiogroup", {
      name: m.limits_policy_member({ name: "Kit" }),
    });
    expect(
      within(policies).getByRole("radio", {
        name: labelOfPolicy("within-a-limit"),
      }),
    ).toHaveAttribute("aria-checked", "true");
    await typeInto(m.limits_requests(), "3");
    await typeInto(m.limits_days(), "7");
    await press(m.action_limits_keep());

    expect(onask).toHaveBeenCalledWith({
      doing: "household-allow",
      limits: {
        name: "Kit",
        policy: "within-a-limit",
        quota: { requests: 3, days: 7 },
      },
    });
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it("starts somebody nothing has limited from trust", async () => {
    tending();
    await press(m.action_limits_member({ name: "Nour" }));
    expect(
      screen.getByRole("radio", { name: labelOfPolicy("trusted") }),
    ).toHaveAttribute("aria-checked", "true");

    await press(m.action_leave_as_is());
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });
});
