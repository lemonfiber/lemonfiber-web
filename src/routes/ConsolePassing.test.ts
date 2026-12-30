import { render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import type { Fetching, Sending } from "@lemonfiber/sdk-ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import Console from "./Console.svelte";
import { household } from "./house";
import { enveloped, fresh, here, key, stack, times } from "./served";
import {
  joinAt,
  linkAt,
  typedCode,
  withCode,
  wouldOffer,
} from "../api/invitations";
import * as m from "../paraglide/messages.js";

const press = (label: string): Promise<void> =>
  userEvent.click(screen.getByRole("button", { name: label }));

const asked = (): HTMLElement =>
  screen.getByRole("status", { name: m.tending_asked() });

/** What whoever holds it can use, as written and as an address would carry it. */
const SECRETS = [joinAt, linkAt, typedCode].flatMap((one) => [
  one,
  encodeURIComponent(one),
]);

/** Each secret a place holds. */
const heldIn = (place: unknown): readonly string[] => {
  const text = typeof place === "string" ? place : JSON.stringify(place);
  return SECRETS.filter(
    (one) => text.includes(one) || text.includes(JSON.stringify(one)),
  );
};

/** Everything the page holds: its words, each attribute and what each box has in it. */
const wholePage = (): readonly string[] => {
  const root = globalThis.document.documentElement;
  return [
    root.textContent,
    ...[root, ...root.querySelectorAll("*")].flatMap((one) => [
      ...Array.from(one.attributes, ({ value }) => value),
      ...(one instanceof HTMLInputElement || one instanceof HTMLTextAreaElement
        ? [one.value]
        : []),
    ]),
  ];
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("what an invitation gives to pass on", () => {
  it("stays on the screen that shows it: in no request, log, address or storage, and gone with the screen", async () => {
    const went: unknown[] = [];
    const fetched = vi.fn();
    vi.stubGlobal("fetch", fetched);
    const logged = (["debug", "error", "info", "log", "warn"] as const).map(
      (level) => vi.spyOn(globalThis.console, level).mockReturnValue(),
    );
    const kept = vi.spyOn(Storage.prototype, "setItem");
    const pushed = vi.spyOn(globalThis.history, "pushState");
    const replaced = vi.spyOn(globalThis.history, "replaceState");
    globalThis.history.replaceState(undefined, "", "/requests");
    const passed: string[] = [];
    const passing = ({ oldURL, newURL }: HashChangeEvent): void => {
      passed.push(oldURL, newURL);
    };
    globalThis.addEventListener("hashchange", passing);

    const sent = fresh();
    const answering = stack(
      {
        acting: {
          invite: [
            { status: 200, body: enveloped("invitation", wouldOffer) },
            { status: 200, body: enveloped("invitation", withCode) },
          ],
        },
        becoming: [],
        reading: {
          "/api/requests": {
            status: 200,
            body: enveloped("household", household),
          },
        },
      },
      sent,
    );
    const sending: Sending = (url, init) => {
      went.push([url, init]);
      return answering(url, init);
    };
    const silent: Fetching = (url, init) => {
      went.push([url, init]);
      return Promise.resolve({ ok: false, status: 500, body: null });
    };
    const { unmount } = render(Console, {
      reaching: { at: here, token: key, sending, fetching: silent },
      onrefused: vi.fn(),
      pausing: () => Promise.resolve(),
    });

    await screen.findByText(m.action_invite_open());
    await press(m.action_invite_open());
    await userEvent.type(screen.getByLabelText(m.invite_name()), "Sam");
    await press(m.action_invite_read());
    await within(asked()).findByText(m.invite_offer_title({ name: "Sam" }));
    await press(m.action_invite_yes({ name: "Sam" }));
    for (const text of [joinAt, linkAt, typedCode]) {
      expect(await within(asked()).findByText(text)).toBeVisible();
    }
    await waitFor(() => {
      expect(times(sent, "/api/requests")).toBeGreaterThan(1);
    });

    for (const name of [m.pass_app_code(), m.pass_link_code()]) {
      const code = within(asked()).getByRole("img", { name });
      expect(code.tagName).toBe("svg");
      expect(code.querySelector("image, use, [href], [src]")).toBeNull();
    }

    expect(wholePage().flatMap(heldIn)).toStrictEqual(
      expect.arrayContaining([joinAt, linkAt, typedCode]),
    );

    unmount();
    expect(went.length).toBeGreaterThan(2);
    expect(heldIn(went)).toStrictEqual([]);
    expect(fetched).not.toHaveBeenCalled();
    for (const spy of [...logged, kept, pushed, replaced]) {
      expect(heldIn(spy.mock.calls)).toStrictEqual([]);
    }
    globalThis.removeEventListener("hashchange", passing);
    expect(heldIn([globalThis.location.href, ...passed])).toStrictEqual([]);
    expect(heldIn(globalThis.localStorage)).toStrictEqual([]);
    expect(heldIn(globalThis.sessionStorage)).toStrictEqual([]);
    expect(heldIn(globalThis.document.cookie)).toStrictEqual([]);
    expect(wholePage().flatMap(heldIn)).toStrictEqual([]);
  });
});
