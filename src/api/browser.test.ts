import { afterEach, describe, expect, it, vi } from "vitest";
import { authenticatorOf, fetching, sending, subscriberOf } from "./browser";

const where = "http://127.0.0.1:7777/api/status";

describe("the transport", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("hands one request to the browser and gives back its answer", async () => {
    const answer = {
      ok: true,
      status: 200,
      text: () => Promise.resolve("{}"),
    };
    const asked = vi.fn(() => Promise.resolve(answer));
    vi.stubGlobal("fetch", asked);

    const init = {
      method: "GET",
      headers: { Accept: "application/json" },
      redirect: "error" as const,
      signal: new AbortController().signal,
    };
    const got = await sending(where, init);

    expect(got).toBe(answer);
    expect(asked).toHaveBeenCalledWith(where, init);
  });

  it("hands one held-open request over the same way", async () => {
    const answer = { ok: true, status: 200, body: null };
    const asked = vi.fn(() => Promise.resolve(answer));
    vi.stubGlobal("fetch", asked);

    const init = {
      headers: { Accept: "text/event-stream" },
      signal: new AbortController().signal,
      redirect: "error" as const,
    };
    const got = await fetching(where, init);

    expect(got).toBe(answer);
    expect(asked).toHaveBeenCalledWith(where, init);
  });
});

describe("the authenticator", () => {
  it("is none where the browser offers no credentials", () => {
    expect(authenticatorOf(undefined)).toBeUndefined();
  });

  it("hands each asking to the browser's credentials", async () => {
    const made = { type: "public-key" } as Credential;
    const create = vi.fn(() => Promise.resolve(made));
    const get = vi.fn(() => Promise.resolve(made));
    const credentials = { create, get } as unknown as CredentialsContainer;
    const authenticating = authenticatorOf(credentials);
    const creating: CredentialCreationOptions = {};
    const getting: CredentialRequestOptions = {};
    expect(await authenticating?.create(creating)).toBe(made);
    expect(await authenticating?.get(getting)).toBe(made);
    expect(create).toHaveBeenCalledWith(creating);
    expect(get).toHaveBeenCalledWith(getting);
  });
});

/** A worker on its way in, settling as `state` once it is told to move. */
function coming(state: ServiceWorkerState): {
  readonly worker: ServiceWorker;
  readonly move: () => void;
} {
  let heard = (): void => undefined;
  const worker = {
    state: "installing" as ServiceWorkerState,
    addEventListener: (_type: string, listener: () => void) => {
      heard = listener;
    },
  };
  return {
    worker: worker as unknown as ServiceWorker,
    move: () => {
      worker.state = state;
      heard();
    },
  };
}

describe("the push manager", () => {
  const written: PushSubscriptionJSON = { endpoint: "the address" };
  const options: PushSubscriptionOptionsInit = { userVisibleOnly: true };

  /** Service workers that register one worker, `installing` on its way in. */
  function workers(installing: ServiceWorker | null): {
    readonly container: ServiceWorkerContainer;
    readonly register: ReturnType<typeof vi.fn>;
    readonly subscribe: ReturnType<typeof vi.fn>;
  } {
    const subscribe = vi.fn(() => Promise.resolve({ toJSON: () => written }));
    const registration = {
      installing,
      waiting: null,
      pushManager: { subscribe },
    };
    const register = vi.fn(() => Promise.resolve(registration));
    return {
      container: { register } as unknown as ServiceWorkerContainer,
      register,
      subscribe,
    };
  }

  it("is none where the browser has no service workers", () => {
    expect(subscriberOf(undefined, "/assets/waking.js")).toBeUndefined();
  });

  it("registers the worker and subscribes its push manager", async () => {
    const { container, register, subscribe } = workers(null);
    const subscribing = subscriberOf(container, "/assets/waking.js");
    expect(await subscribing?.subscribe(options)).toBe(written);
    expect(register).toHaveBeenCalledWith("/assets/waking.js");
    expect(subscribe).toHaveBeenCalledWith(options);
  });

  it("subscribes once a worker on its way in is active", async () => {
    const { worker, move } = coming("activated");
    const { container, subscribe } = workers(worker);
    const asked = subscriberOf(container, "/assets/waking.js")?.subscribe(
      options,
    );
    await Promise.resolve();
    await Promise.resolve();
    expect(subscribe).not.toHaveBeenCalled();
    move();
    expect(await asked).toBe(written);
  });

  it("subscribes nothing where the worker is never installed", async () => {
    const { worker, move } = coming("redundant");
    const { container, subscribe } = workers(worker);
    const asked = subscriberOf(container, "/assets/waking.js")?.subscribe(
      options,
    );
    await Promise.resolve();
    await Promise.resolve();
    move();
    await expect(asked).rejects.toThrow("not installed");
    expect(subscribe).not.toHaveBeenCalled();
  });

  it("keeps waiting while a worker on its way in is only installed", async () => {
    const { worker, move } = coming("installed");
    const { container, subscribe } = workers(worker);
    void subscriberOf(container, "/assets/waking.js")?.subscribe(options);
    await Promise.resolve();
    await Promise.resolve();
    move();
    await Promise.resolve();
    expect(subscribe).not.toHaveBeenCalled();
  });
});
