import type { Fetching, Sending } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import { Keying } from "./keying.svelte";
import { enveloped, here, key } from "./served";
import { KEYED, REGISTERED } from "../api/waking";
import { browserWoken, pushKey, vendorNote, woken } from "../api/keylists";
import type { Subscribing } from "../api/webpush";

/** The stream is never opened here, so nothing needs to answer it. */
const silent: Fetching = () =>
  Promise.resolve({ ok: false, status: 500, body: null });

interface Sent {
  readonly at: string;
  readonly body: unknown;
}

interface Answer {
  readonly status: number;
  readonly body: string;
}

/** A refusal lemonfiber words, under `code`. */
const refused = (code: string, summary: string, status = 422): Answer => ({
  status,
  body: enveloped("error", {
    code,
    summary,
    meaning: "Nothing was kept.",
    remedies: [],
    severity: "error",
    state: "actionable",
  }),
});

/** The address this browser's push service gave. */
const endpoint = ["https:", "", "push.example.test", "laptop"].join("/");

/** A push manager that subscribes as a browser does. */
const subscribing: Subscribing = {
  subscribe: () =>
    Promise.resolve({ endpoint, keys: { p256dh: "cHVi", auth: "c2Vj" } }),
};

/** A run whose routes answer as told, by path, noting what was sent. */
function waking(
  answers: Partial<Record<string, Answer>>,
  sent: Sent[],
  subscriber: Subscribing | "absent" = subscribing,
): { keying: Keying; onrefused: ReturnType<typeof vi.fn> } {
  const sending: Sending = (url, init) => {
    const path = url.replace(here, "").replace(/\?.*$/, "");
    sent.push({
      at: `${init.method} ${path}`,
      body: init.body === undefined ? undefined : JSON.parse(init.body),
    });
    const answer = answers[`${init.method} ${path}`] ?? {
      status: 404,
      body: "",
    };
    return Promise.resolve({
      ok: answer.status < 400,
      status: answer.status,
      text: () => Promise.resolve(answer.body),
    });
  };
  const onrefused = vi.fn();
  const keying = new Keying({
    reaching: () => ({
      at: here,
      token: key,
      sending,
      fetching: silent,
      subscribing: subscriber === "absent" ? undefined : subscriber,
    }),
    onrefused,
  });
  return { keying, onrefused };
}

const answering: Record<string, Answer> = {
  "GET /api/push-endpoints/key": {
    status: 200,
    body: enveloped(KEYED, pushKey),
  },
  "POST /api/push-endpoints": {
    status: 200,
    body: enveloped(REGISTERED, browserWoken),
  },
  "GET /api/push-endpoints": {
    status: 200,
    body: enveloped("push-endpoints", woken),
  },
};

/** Wake this browser through the keyer, and let what it asked settle. */
async function woke(keying: Keying, name = "laptop"): Promise<void> {
  keying.keyer.waker.onwake(name);
  await vi.waitFor(() => {
    expect(keying.keyer.waker.said).toBeDefined();
  });
}

describe("waking this browser", () => {
  it("is offered where the browser has a push manager to hand", () => {
    expect(waking({}, []).keying.keyer.waker.wakeable).toBe(true);
    expect(waking({}, [], "absent").keying.keyer.waker.wakeable).toBe(false);
  });

  it("subscribes with the stack's key, registers the subscription by name and lists the phones again", async () => {
    const sent: Sent[] = [];
    const { keying } = waking(answering, sent);
    await woke(keying);
    expect(sent.map((one) => one.at)).toEqual([
      "GET /api/push-endpoints/key",
      "POST /api/push-endpoints",
      "GET /api/push-endpoints",
    ]);
    expect(sent[1]?.body).toEqual({
      name: "laptop",
      endpoint,
      p256dh: "cHVi",
      auth: "c2Vj",
    });
    expect(keying.keyer.waker.said).toBe(
      `This browser is woken as laptop. ${vendorNote}`,
    );
    await vi.waitFor(() => {
      expect(keying.keyer.woken).toEqual({ ok: true, value: woken });
    });
    expect(keying.keyer.waker.busy).toBe(false);
  });

  it("says only that it was registered where lemonfiber gives no note", async () => {
    const { keying } = waking(
      {
        ...answering,
        "POST /api/push-endpoints": {
          status: 200,
          body: enveloped(REGISTERED, { ...browserWoken, note: null }),
        },
      },
      [],
    );
    await woke(keying);
    expect(keying.keyer.waker.said).toBe("This browser is woken as laptop.");
  });

  it("registers nothing where notifications are turned down, and says so", async () => {
    const sent: Sent[] = [];
    const { keying } = waking(answering, sent, {
      subscribe: () =>
        Promise.reject(new DOMException("no", "NotAllowedError")),
    });
    await woke(keying);
    expect(keying.keyer.waker.said).toBe(
      "Notifications were turned down for this page, so nothing was registered.",
    );
    expect(sent.map((one) => one.at)).toEqual(["GET /api/push-endpoints/key"]);
  });

  it("says why lemonfiber refused the registration, in its words", async () => {
    const { keying } = waking(
      {
        ...answering,
        "POST /api/push-endpoints": refused("PUSH-9", "Browser waking is off."),
      },
      [],
    );
    await woke(keying);
    expect(keying.keyer.waker.said).toMatchObject({
      said: "Browser waking is off.",
    });
  });

  it("passes a refused key on, and subscribes nothing", async () => {
    const subscribe = vi.fn(subscribing.subscribe);
    const { keying, onrefused } = waking(
      { "GET /api/push-endpoints/key": refused("AUTH-1", "No key.", 401) },
      [],
      { subscribe },
    );
    await woke(keying);
    expect(onrefused).toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
  });

  it("asks nothing where the browser has no push manager", async () => {
    const sent: Sent[] = [];
    const { keying } = waking(answering, sent, "absent");
    keying.keyer.waker.onwake("laptop");
    await Promise.resolve();
    expect(sent).toEqual([]);
    expect(keying.keyer.waker.said).toBeUndefined();
  });

  it("asks nothing where the run cannot be reached", async () => {
    const keying = new Keying({
      reaching: () => ({
        at: "not an address",
        token: key,
        sending: () => Promise.reject(new Error("unreached")),
        fetching: silent,
        subscribing,
      }),
      onrefused: vi.fn(),
    });
    await woke(keying);
    expect(keying.keyer.waker.said).toBeDefined();
  });
});
