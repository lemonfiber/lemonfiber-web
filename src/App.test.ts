import { cleanup, render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import {
  API_VERSION,
  TOKEN_HEADER,
  type Fetching,
  type Sending,
} from "@lemonfiber/sdk-ts";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.svelte";
import { memberOf, remember, remembered } from "./api/token";
import { stack, worstService } from "./routes/fixture";
import { fresh, setUp } from "./api/setups";
import { kitsId, kitsShelf, yours } from "./routes/mine";
import { nameOfRoom } from "./lib/rooms";
import { nameOf } from "./lib/route";
import * as m from "./paraglide/messages.js";
import { kitsTelling } from "./api/hearings";

const key = ["a", "run", "key"].join("-");
const session = ["a", "session", "secret"].join("-");
const password = ["a", "chosen", "password"].join("-");
const here = "http://127.0.0.1:7777";

const enveloped = (kind: string, data: unknown): string =>
  JSON.stringify({ api_version: API_VERSION, kind, data });

/** What a set-up machine answers a read with: setup's standing, or the stack. */
const readOf = (url: string): string =>
  url.endsWith("/api/setup")
    ? enveloped("wizard", setUp)
    : enveloped("status", stack);

const answering: Sending = (url) =>
  Promise.resolve({
    ok: true,
    status: 200,
    text: () => Promise.resolve(readOf(url)),
  });

/** A run that admits one password and answers every read from the fixture. */
const admitting: Sending = (url) =>
  Promise.resolve({
    ok: true,
    status: 200,
    text: () =>
      Promise.resolve(
        url.endsWith("/api/session")
          ? enveloped("admission", {
              token: session,
              until: 1_789_851_600,
            })
          : readOf(url),
      ),
  });

const refusing: Sending = () =>
  Promise.resolve({ ok: false, status: 401, text: () => Promise.resolve("") });

const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

const app = (sending: Sending = answering): void => {
  render(App, {
    at: here,
    store: sessionStorage,
    sending,
    fetching: silent,
    reloading: () => undefined,
  });
};

/** Each screen the app loads by itself, loaded once so no case waits on it. */
const SCREENS_WITHIN = 60_000;
beforeAll(async () => {
  await import("./routes/Setup.svelte");
  await import("./routes/Member.svelte");
}, SCREENS_WITHIN);

describe("App", () => {
  beforeEach(() => {
    sessionStorage.clear();
    globalThis.history.replaceState(undefined, "", "/");
    document.title = "";
  });

  // There is no cookie, no session and nowhere to look the key up.
  it("asks for the key before it asks lemonfiber for anything", () => {
    app();
    expect(
      screen.getByRole("heading", { level: 1, name: m.member_house() }),
    ).toBeInTheDocument();
  });

  it("opens the console once it is given one", async () => {
    app();

    await userEvent.type(screen.getByLabelText(m.unlock_label()), key);
    await userEvent.click(
      screen.getByRole("button", { name: m.unlock_open() }),
    );

    expect(await screen.findByText(worstService.name)).toBeInTheDocument();
    expect(remembered(sessionStorage)).toBe(key);
  });

  // A password is exchanged once for a session, which travels in the same
  // header the key does — so everything above the door holds one thing.
  it("opens the console for a password, and keeps what it was given for it", async () => {
    app(admitting);

    await userEvent.type(
      screen.getByLabelText(m.wayin_password_label()),
      password,
    );
    await userEvent.click(
      screen.getByRole("button", { name: m.wayin_signin() }),
    );

    expect(await screen.findByText(worstService.name)).toBeInTheDocument();
    expect(remembered(sessionStorage)).toBe(session);
  });

  // The password itself is sent once and never again. A credential re-sent on
  // every request is a credential with more chances to leak.
  it("sends the password once, and nothing after that carries it", async () => {
    const sent = vi.fn(admitting);
    render(App, {
      at: here,
      store: sessionStorage,
      sending: sent,
      fetching: silent,
      reloading: () => undefined,
    });

    await userEvent.type(
      screen.getByLabelText(m.wayin_password_label()),
      password,
    );
    await userEvent.click(
      screen.getByRole("button", { name: m.wayin_signin() }),
    );
    await screen.findByText(worstService.name);

    const carrying = sent.mock.calls.filter(([, init]) =>
      JSON.stringify(init).includes(password),
    );
    expect(carrying).toHaveLength(1);
    expect(sent.mock.calls.length).toBeGreaterThan(1);
  });

  // A reload keeps the key, so a page that comes back does not stop to ask.
  it("opens straight away where this tab already has one", async () => {
    remember(sessionStorage, key);
    app();

    expect(await screen.findByText(worstService.name)).toBeInTheDocument();
  });

  // A key is minted once per run, so a refusal means this page holds one from a
  // run that has ended. There is nothing to retry.
  it("forgets a key the run refuses, and asks again", async () => {
    remember(sessionStorage, key);
    app(refusing);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: m.member_house(),
      }),
    ).toBeInTheDocument();
    expect(remembered(sessionStorage)).toBeUndefined();
    expect(document.title).toBe(m.member_house());
  });

  // The whole page is swapped under whoever was reading the console. A reader
  // who cannot see that happen is told nothing unless the screen that replaced
  // it says so, and is left standing on the document unless it takes the focus
  // the old screen dropped.
  it("says why the console went, and stands the reader at the top of it", async () => {
    remember(sessionStorage, key);
    app(refusing);

    const heading = await screen.findByRole("heading", {
      level: 1,
      name: m.member_house(),
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      m.unlock_refused_lead(),
    );
    expect(heading).toHaveFocus();
  });

  // A tab that never had a key is not a handover, and nothing was taken away.
  it("says nothing of the sort, and takes no focus, on a first visit", () => {
    app();

    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByRole("heading", { level: 1, name: m.member_house() }),
    ).not.toHaveFocus();
  });
});

/** What lemonfiber says to a session that no longer stands. */
const nobody = "This request carried no token or session this run admits.";

/**
 * A run that admits a household member, answers their own reads, and refuses
 * everything else as not theirs — until they are removed, after which it
 * refuses them outright.
 */
function aMembersRun(state: { removed: boolean }): Sending {
  return vi.fn((url: string) => {
    const path = new URL(url).pathname;
    const answer = (status: number, body: string) =>
      Promise.resolve({
        ok: status >= 200 && status < 300,
        status,
        text: () => Promise.resolve(body),
      });
    if (path === "/api/session" || path === "/api/session/code")
      return answer(
        200,
        enveloped("admission", {
          member: kitsId,
          token: session,
          until: 1_789_851_600,
        }),
      );
    if (state.removed) return answer(403, nobody);
    if (path === "/api/requests")
      return answer(200, enveloped("household", yours));
    if (path === "/api/held") return answer(200, enveloped("held", kitsShelf));
    if (path === "/api/notify/mine")
      return answer(200, enveloped("notify-mine", kitsTelling));
    return answer(403, "This is not something this account may ask for.");
  });
}

describe("what is drawn follows who signed in", () => {
  beforeEach(() => {
    sessionStorage.clear();
    globalThis.history.replaceState(undefined, "", "/");
  });

  const signIn = async (name?: string): Promise<void> => {
    if (name !== undefined)
      await userEvent.type(screen.getByLabelText(m.wayin_name_label()), name);
    await userEvent.type(
      screen.getByLabelText(m.wayin_password_label()),
      password,
    );
    await userEvent.click(
      screen.getByRole("button", { name: m.wayin_signin() }),
    );
  };

  // One form, and what it opens is the account lemonfiber said signed in.
  it("opens a household member's own surface at the same form the operator uses", async () => {
    app(aMembersRun({ removed: false }));

    await signIn("Kit");

    expect(await screen.findByText("Andor")).toBeInTheDocument();
    expect(document.title).toBe(m.member_house());
    expect(
      screen.getByRole("link", { name: new RegExp(nameOfRoom("held")) }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: new RegExp(nameOf("logs")) }),
    ).toBeNull();
    expect(memberOf(sessionStorage)).toBe(kitsId);
  });

  // A house whose accounts an outside service keeps signs its members in by a
  // code that service approves, and what that opens is the member's own.
  it("opens a household member's own surface once a code let them in", async () => {
    app(aMembersRun({ removed: false }));

    await userEvent.click(
      screen.getByRole("button", { name: m.wayin_code_ask() }),
    );

    expect(await screen.findByText("Andor")).toBeInTheDocument();
    expect(memberOf(sessionStorage)).toBe(kitsId);
  });

  // Not the address: a member who signed in at the console's address for the
  // logs is still a member, and is shown lemonfiber's refusal of that read.
  it("opens a member's own surface whatever address they signed in at", async () => {
    globalThis.history.replaceState(undefined, "", "/logs");
    app(aMembersRun({ removed: false }));

    await signIn("Kit");

    expect(await screen.findByText(m.member_away_lead())).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: m.panel_scrollback() }),
    ).toBeNull();
  });

  it("says a member's page is in use once they are in, and the operator's never", async () => {
    const theirs = aMembersRun({ removed: false });
    app(theirs);
    await signIn("Kit");
    await screen.findByText("Andor");

    const spoke = (sent: Sending): number =>
      vi
        .mocked(sent)
        .mock.calls.filter(
          ([url]) => new URL(url).pathname === "/api/actions/spoke",
        ).length;
    expect(spoke(theirs)).toBe(1);
    cleanup();
    sessionStorage.clear();

    const operators = vi.fn(admitting);
    app(operators);
    await signIn();
    await screen.findByText(worstService.name);
    expect(spoke(operators)).toBe(0);
  });

  it("opens the console where lemonfiber said the operator signed in", async () => {
    app(admitting);

    await signIn();

    expect(await screen.findByText(worstService.name)).toBeInTheDocument();
    expect(memberOf(sessionStorage)).toBeUndefined();
  });

  it("names the house in the tab, and the product only once the operator is in", async () => {
    app(admitting);
    expect(document.title).toBe(m.member_house());

    await signIn();

    await screen.findByText(worstService.name);
    expect(document.title).toBe(m.product_name());
  });

  it("opens a member's own surface again after a reload", async () => {
    remember(sessionStorage, session, kitsId);
    app(aMembersRun({ removed: false }));

    expect(await screen.findByText("Andor")).toBeInTheDocument();
  });

  // Removed from the household while signed in: the next call is refused, and
  // the surface returns to signed out rather than rendering what it had.
  it("signs out a member lemonfiber stops taking, and keeps nothing it drew", async () => {
    const state = { removed: false };
    app(aMembersRun(state));
    await signIn("Kit");
    await screen.findByText("Andor");

    state.removed = true;
    await userEvent.click(
      screen.getByRole("link", { name: new RegExp(nameOfRoom("held")) }),
    );

    const heading = await screen.findByRole("heading", {
      level: 1,
      name: m.member_house(),
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      m.unlock_signed_out_lead(),
    );
    expect(screen.getByText(nobody)).toBeInTheDocument();
    expect(document.title).toBe(m.member_house());
    expect(screen.queryByText("Andor")).toBeNull();
    expect(screen.queryByText("Arrival")).toBeNull();
    expect(heading).toHaveFocus();
    expect(remembered(sessionStorage)).toBeUndefined();
    expect(memberOf(sessionStorage)).toBeUndefined();
  });
});

/**
 * A run that answers signing out the way it is told to, and every other read
 * the way `others` does. `unreachable` is a house that never answers it.
 */
function leaving(
  ended: boolean | "unreachable",
  others: Sending = answering,
): Sending {
  return vi.fn((url: string, init: Parameters<Sending>[1]) => {
    if (new URL(url).pathname !== "/api/session" || init.method !== "DELETE")
      return others(url, init);
    if (ended === "unreachable")
      return Promise.reject(new TypeError("Failed to fetch"));
    return Promise.resolve({
      ok: true,
      status: 200,
      text: () => Promise.resolve(enveloped("signed-out", { ended })),
    });
  });
}

/** Every time signing out was asked, with the header it carried. */
const signingOut = (sent: Sending): (string | undefined)[] =>
  vi
    .mocked(sent)
    .mock.calls.filter(
      ([url, init]) =>
        new URL(url).pathname === "/api/session" && init.method === "DELETE",
    )
    .map(([, init]) => init.headers[TOKEN_HEADER]);

describe("signing out", () => {
  beforeEach(() => {
    sessionStorage.clear();
    globalThis.history.replaceState(undefined, "", "/");
  });

  const signOut = async (): Promise<HTMLElement> => {
    await userEvent.click(
      await screen.findByRole("button", { name: m.shell_sign_out() }),
    );
    return screen.findByRole("heading", { level: 1, name: m.member_house() });
  };

  it.each([true, false])(
    "asks the house to end what this tab holds, forgets it, and says so (ended %s)",
    async (ended) => {
      const sent = leaving(ended);
      remember(sessionStorage, key);
      app(sent);
      await screen.findByText(worstService.name);

      const heading = await signOut();

      expect(signingOut(sent)).toEqual([key]);
      expect(screen.getByRole("status")).toHaveTextContent(
        m.unlock_left_lead(),
      );
      expect(screen.getByText(m.unlock_left_prose())).toBeInTheDocument();
      expect(screen.queryByRole("alert")).toBeNull();
      expect(heading).toHaveFocus();
      expect(screen.queryByText(worstService.name)).toBeNull();
      expect(remembered(sessionStorage)).toBeUndefined();
    },
  );

  it("forgets what this tab holds where the house cannot be told, and says it was not", async () => {
    remember(sessionStorage, key);
    app(leaving("unreachable"));
    await screen.findByText(worstService.name);

    await signOut();

    expect(screen.getByRole("status")).toHaveTextContent(
      m.unlock_left_untold_lead(),
    );
    expect(screen.getByText(m.unlock_left_untold_prose())).toBeInTheDocument();
    expect(remembered(sessionStorage)).toBeUndefined();
  });

  it("signs the operator out of the setup wizard, from its heading", async () => {
    const unset: Sending = (url, init) =>
      new URL(url).pathname === "/api/setup"
        ? Promise.resolve({
            ok: true,
            status: 200,
            text: () => Promise.resolve(enveloped("wizard", fresh)),
          })
        : answering(url, init);
    const sent = leaving(true, unset);
    remember(sessionStorage, key);
    app(sent);
    const title = await screen.findByRole("heading", {
      level: 1,
      name: m.wizard_title(),
    });

    expect(title.parentElement).toContainElement(
      screen.getByRole("button", { name: m.shell_sign_out() }),
    );
    await signOut();

    expect(signingOut(sent)).toEqual([key]);
    expect(screen.getByRole("status")).toHaveTextContent(m.unlock_left_lead());
    expect(remembered(sessionStorage)).toBeUndefined();
  });

  it("signs a household member out of their own surface", async () => {
    const sent = leaving(true, aMembersRun({ removed: false }));
    remember(sessionStorage, session, kitsId);
    app(sent);
    await screen.findByText("Andor");

    await signOut();

    expect(signingOut(sent)).toEqual([session]);
    expect(screen.getByRole("status")).toHaveTextContent(m.unlock_left_lead());
    expect(screen.queryByText("Andor")).toBeNull();
    expect(remembered(sessionStorage)).toBeUndefined();
    expect(memberOf(sessionStorage)).toBeUndefined();
  });

  it("keeps saying they signed out when a read asked before it is refused after", async () => {
    let refuse: () => void = () => undefined;
    const late: Sending = (url, init) =>
      new URL(url).pathname === "/api/requests"
        ? new Promise((resolve) => {
            refuse = () => {
              resolve({
                ok: false,
                status: 403,
                text: () => Promise.resolve(nobody),
              });
            };
          })
        : aMembersRun({ removed: false })(url, init);
    remember(sessionStorage, session, kitsId);
    app(leaving(true, late));

    await signOut();
    refuse();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(m.unlock_left_lead());
  });

  it("opens again for whoever signs in after", async () => {
    app(leaving(true, admitting));
    await userEvent.type(
      screen.getByLabelText(m.wayin_password_label()),
      password,
    );
    await userEvent.click(
      screen.getByRole("button", { name: m.wayin_signin() }),
    );
    await screen.findByText(worstService.name);
    await signOut();

    await userEvent.type(
      screen.getByLabelText(m.wayin_password_label()),
      password,
    );
    await userEvent.click(
      screen.getByRole("button", { name: m.wayin_signin() }),
    );

    expect(await screen.findByText(worstService.name)).toBeInTheDocument();
    expect(screen.queryByText(m.unlock_left_lead())).toBeNull();
  });
});
