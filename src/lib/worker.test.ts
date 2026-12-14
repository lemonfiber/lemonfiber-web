import { describe, expect, it, vi } from "vitest";
import { deviceName } from "./devicename";
import { serve, type Scope } from "./worker";

/** The address this browser's push service gave. */
const ENDPOINT = ["https:", "", "push.example.test", "abc"].join("/");

/** What the core answers a read of a wake with. */
const SAID = {
  api_version: 1,
  kind: "wake",
  data: { id: "w1", title: "Ready", says: "Dune is ready to watch.", at: 1 },
};

/** The household's one fixed sentence. */
const SENTENCE = "There is news from home.";

/** A worker served over a scope that keeps each listener, its transport answering with `answered`. */
function served(
  answered: (url: string) => Promise<Response>,
  subscription: { readonly endpoint: string } | null = { endpoint: ENDPOINT },
): {
  readonly listeners: Map<string, (event: unknown) => void>;
  readonly showNotification: ReturnType<typeof vi.fn>;
  readonly openWindow: ReturnType<typeof vi.fn>;
  readonly sent: ReturnType<typeof vi.fn>;
} {
  const listeners = new Map<string, (event: unknown) => void>();
  const showNotification = vi.fn(() => Promise.resolve());
  const openWindow = vi.fn(() => Promise.resolve(null));
  const sent = vi.fn((url: string) => answered(url));
  const scope = {
    registration: {
      scope: "http://localhost:7777/assets/",
      showNotification,
      pushManager: { getSubscription: () => Promise.resolve(subscription) },
    },
    clients: { openWindow },
    addEventListener: (type: string, listener: (event: unknown) => void) => {
      listeners.set(type, listener);
    },
  } as unknown as Scope;
  serve(scope, sent);
  return { listeners, showNotification, openWindow, sent };
}

/** A push carrying `data`, settled once what it was kept alive for is. */
async function pushed(
  listeners: Map<string, (event: unknown) => void>,
  data: { readonly json: () => unknown } | null,
): Promise<void> {
  let handled: Promise<unknown> = Promise.resolve();
  listeners.get("push")?.({
    data,
    waitUntil: (until: Promise<unknown>) => {
      handled = until;
    },
  });
  await handled;
}

/** A push sealing `sealed`. */
function sealing(sealed: () => unknown): { readonly json: () => unknown } {
  return { json: sealed };
}

/** The core answering every read of a wake with `body` under `status`, and anything else with nothing. */
function answering(status: number, body: unknown) {
  return (url: string): Promise<Response> =>
    Promise.resolve(
      url.includes("/api/wakes/")
        ? new Response(JSON.stringify(body), { status })
        : new Response("{}", { status: 200 }),
    );
}

describe("the surface's worker", () => {
  it("confirms a wake by the cookie and shows exactly what the core says it said", async () => {
    const { listeners, showNotification, sent } = served(answering(200, SAID));
    await pushed(
      listeners,
      sealing(() => ({ wake: true, id: "w1" })),
    );

    expect(sent).toHaveBeenCalledWith(
      "http://localhost:7777/api/actions/push-woken",
      {
        method: "POST",
        redirect: "error",
        signal: expect.any(AbortSignal) as AbortSignal,
        headers: {
          "content-type": "application/json",
          "X-Lemonfiber-Session": "cookie",
        },
        body: JSON.stringify({ name: await deviceName(ENDPOINT), id: "w1" }),
      },
    );
    expect(sent).toHaveBeenCalledWith("http://localhost:7777/api/wakes/w1", {
      method: "GET",
      redirect: "error",
      headers: { Accept: "application/json" },
      signal: expect.any(AbortSignal) as AbortSignal,
    });
    expect(showNotification).toHaveBeenCalledWith("Ready", {
      body: "Dune is ready to watch.",
    });
  });

  it("confirms a wake under the name it carries, as one the console registered under a typed name", async () => {
    const { listeners, sent } = served(answering(200, SAID), null);
    await pushed(
      listeners,
      sealing(() => ({ wake: true, id: "w1", name: "kitchen-laptop" })),
    );
    expect(sent).toHaveBeenCalledWith(
      "http://localhost:7777/api/actions/push-woken",
      expect.objectContaining({
        body: JSON.stringify({ name: "kitchen-laptop", id: "w1" }),
      }),
    );
  });

  it("confirms a wake under the name drawn from its subscription where it carries no name", async () => {
    for (const name of ["", 7, null]) {
      const { listeners, sent } = served(answering(200, SAID));
      await pushed(
        listeners,
        sealing(() => ({ wake: true, id: "w1", name })),
      );
      expect(sent).toHaveBeenCalledWith(
        "http://localhost:7777/api/actions/push-woken",
        expect.objectContaining({
          body: JSON.stringify({ name: await deviceName(ENDPOINT), id: "w1" }),
        }),
      );
    }
  });

  it("shows the household's one sentence where no session reads for it", async () => {
    const { listeners, showNotification, sent } = served(
      answering(401, { api_version: 1, kind: "error", data: {} }),
    );
    await pushed(
      listeners,
      sealing(() => ({ wake: true, id: "w1" })),
    );
    expect(sent).toHaveBeenCalledTimes(2);
    expect(showNotification).toHaveBeenCalledWith(SENTENCE);
  });

  it("shows the household's sentence where the core is out of reach or answers with no wake", async () => {
    for (const answered of [
      () => Promise.reject(new TypeError("offline")),
      answering(200, { api_version: 1, kind: "push-key", data: {} }),
      answering(200, { kind: "wake" }),
    ]) {
      const { listeners, showNotification } = served(answered);
      await pushed(
        listeners,
        sealing(() => ({ wake: true, id: "w1" })),
      );
      expect(showNotification).toHaveBeenCalledWith(SENTENCE);
    }
  });

  it("asks nothing and shows the household's sentence on a push that is no wake", async () => {
    for (const data of [
      null,
      sealing(() => {
        throw new SyntaxError("not JSON");
      }),
      sealing(() => null),
      sealing(() => "w1"),
      sealing(() => ({ wake: true })),
      sealing(() => ({ wake: true, id: "" })),
    ]) {
      const { listeners, showNotification, sent } = served(
        answering(200, SAID),
      );
      await pushed(listeners, data);
      expect(sent).not.toHaveBeenCalled();
      expect(showNotification).toHaveBeenCalledWith(SENTENCE);
    }
  });

  it("reads what a wake said without confirming it where this browser holds no subscription", async () => {
    const { listeners, showNotification, sent } = served(
      answering(200, SAID),
      null,
    );
    await pushed(
      listeners,
      sealing(() => ({ wake: true, id: "w1" })),
    );
    expect(sent).toHaveBeenCalledTimes(1);
    expect(showNotification).toHaveBeenCalledWith("Ready", {
      body: "Dune is ready to watch.",
    });
  });

  it("closes what it showed on a press and opens the surface", () => {
    const { listeners, openWindow } = served(answering(200, SAID));
    const close = vi.fn();
    const waitUntil = vi.fn();
    listeners.get("notificationclick")?.({
      notification: { close },
      waitUntil,
    });
    expect(close).toHaveBeenCalled();
    expect(openWindow).toHaveBeenCalledWith("http://localhost:7777/");
    expect(waitUntil).toHaveBeenCalledWith(openWindow.mock.results[0]?.value);
  });

  it("handles no request and keeps nothing", () => {
    const { listeners } = served(answering(200, SAID));
    expect([...listeners.keys()].sort()).toEqual(["notificationclick", "push"]);
  });
});
