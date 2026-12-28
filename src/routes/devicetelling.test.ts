import type { Sending } from "@lemonfiber/sdk-ts";
import { describe, expect, it, vi } from "vitest";
import { enveloped, refusedAs, replying } from "../api/bodies";
import { deviceName } from "../lib/devicename";
import { KEY } from "../api/devicewaking";
import type { Able } from "../lib/able";
import { Hearing } from "./hearing.svelte";
import { kitsTelling } from "../api/hearings";
import { browserWoken, pushKey } from "../api/keylists";
import type { Subscribing } from "../api/webpush";
import { fetching, here, session } from "./Member.testing";
import { kitsId } from "./mine";

interface Sent {
  readonly at: string;
  readonly body: unknown;
}

/** The address this device's push service gave. */
const endpoint = ["https:", "", "push.example.test", "kits"].join("/");

/** A push manager that subscribes as a browser does. */
const subscribing: Subscribing = {
  subscribe: () =>
    Promise.resolve({ endpoint, keys: { p256dh: "cHVi", auth: "c2Vj" } }),
};

/** What lemonfiber answers a member, by method and path. */
type Answers = Partial<Record<string, { status: number; body: string }>>;

const answering: Answers = {
  "GET /api/notify/mine": {
    status: 200,
    body: enveloped("notify-mine", kitsTelling),
  },
  "GET /api/push-endpoints/key": {
    status: 200,
    body: enveloped("push-key", pushKey),
  },
  "POST /api/push-endpoints": {
    status: 200,
    body: enveloped("push-endpoint", { ...browserWoken, note: null }),
  },
};

/** A member's rooms, reached through routes answering as told, noting what was sent. */
function hearing(
  answers: Answers,
  sent: Sent[],
  subscriber: Subscribing | "absent" = subscribing,
): { of: Hearing; turned: ReturnType<typeof vi.fn> } {
  const sending: Sending = (url, init) => {
    const path = new URL(url).pathname;
    sent.push({
      at: `${init.method} ${path}`,
      body: init.body === undefined ? undefined : JSON.parse(init.body),
    });
    const answer = answers[`${init.method} ${path}`] ?? {
      status: 404,
      body: "",
    };
    return Promise.resolve(replying(answer.status, answer.body));
  };
  const turned = vi.fn();
  const of = new Hearing(
    () => ({
      reaching: {
        at: here,
        token: session,
        sending,
        fetching,
        subscribing: subscriber === "absent" ? undefined : subscriber,
      },
      member: kitsId,
    }),
    turned,
    undefined,
  );
  return { of, turned };
}

/** What the session can use, with waking a browser as `standing`, or nothing said of it. */
const woken = (
  standing: Able["capabilities"][string] | undefined,
): Promise<Able | undefined> =>
  Promise.resolve(
    standing === undefined
      ? undefined
      : { scope: "member", capabilities: { [KEY]: standing } },
  );

const settle = (): Promise<void> => new Promise((done) => setTimeout(done));

describe("being told on this device", () => {
  it("is offered on the list of what they asked for, where the house lets a browser be woken", async () => {
    const { of } = hearing(answering, []);
    of.arrive({ room: "asked" }, woken("available"));
    await settle();
    expect(of.device).toEqual({ at: "offered" });
  });

  it.each(["unconfigured", "unpermitted", undefined] as const)(
    "is not offered, nor the key read, where lemonfiber said waking a browser is %s",
    async (standing) => {
      const sent: Sent[] = [];
      const { of } = hearing(answering, sent);
      of.arrive({ room: "asked" }, woken(standing));
      await settle();
      expect(of.device).toBeUndefined();
      expect(sent.map((one) => one.at)).toEqual(["GET /api/notify/mine"]);
    },
  );

  it("is not offered in a room gone to before lemonfiber said so", async () => {
    const sent: Sent[] = [];
    const { of } = hearing(answering, sent);
    of.arrive({ room: "asked" }, woken("available"));
    of.arrive({ room: "find" }, woken("available"));
    await settle();
    expect(of.device).toBeUndefined();
    expect(sent.map((one) => one.at)).not.toContain(`GET ${KEY}`);
  });

  it("is not offered where the key is refused after all, and the session stands", async () => {
    const { of, turned } = hearing(
      {
        ...answering,
        "GET /api/push-endpoints/key": {
          status: 403,
          body: refusedAs("BROWSER_PUSH_OFF", "Browser waking is off."),
        },
      },
      [],
    );
    of.arrive({ room: "asked" }, woken("available"));
    await settle();
    expect(of.device).toBeUndefined();
    expect(turned).not.toHaveBeenCalled();
  });

  it("is not offered, nor the key read, where the browser has no push manager", async () => {
    const sent: Sent[] = [];
    const { of } = hearing(answering, sent, "absent");
    of.arrive({ room: "asked" }, woken("available"));
    await settle();
    expect(of.device).toBeUndefined();
    expect(sent.map((one) => one.at)).toEqual(["GET /api/notify/mine"]);
  });

  it("subscribes this browser and registers it as their own, under a name drawn from its address", async () => {
    const sent: Sent[] = [];
    const { of } = hearing(answering, sent);
    of.arrive({ room: "asked" }, woken("available"));
    await settle();
    of.onDevice();
    expect(of.device).toEqual({ at: "sending" });
    await vi.waitFor(() => {
      expect(of.device).toEqual({ at: "told" });
    });
    expect(sent.at(-1)).toEqual({
      at: "POST /api/push-endpoints",
      body: {
        name: await deviceName(endpoint),
        endpoint,
        p256dh: "cHVi",
        auth: "c2Vj",
      },
    });
  });

  it("names the same subscription the same, and takes the name already held as told", async () => {
    expect(await deviceName(endpoint)).toBe(await deviceName(endpoint));
    expect(await deviceName(endpoint)).toMatch(/^browser-[0-9a-f]{16}$/);
    expect(await deviceName(`${endpoint}-2`)).not.toBe(
      await deviceName(endpoint),
    );
    const { of } = hearing(
      {
        ...answering,
        "POST /api/push-endpoints": {
          status: 409,
          body: refusedAs("PUSH_NAME_TAKEN", "That name is taken."),
        },
      },
      [],
    );
    of.arrive({ room: "asked" }, woken("available"));
    await settle();
    await of.tellDevice();
    expect(of.device).toEqual({ at: "told" });
  });

  it("says why it did not go through, and asks once at a time", async () => {
    const sent: Sent[] = [];
    const { of } = hearing(
      {
        ...answering,
        "POST /api/push-endpoints": {
          status: 422,
          body: refusedAs("NOT_A_PUSH_NAME", "That cannot name one."),
        },
      },
      sent,
    );
    of.arrive({ room: "asked" }, woken("available"));
    await settle();
    of.onDevice();
    of.onDevice();
    await vi.waitFor(() => {
      expect(of.device).toEqual({
        at: "unchosen",
        said: "That cannot name one.",
      });
    });
    expect(sent.filter((one) => one.at.startsWith("POST"))).toHaveLength(1);
  });

  it("says notifications are turned off for the page, and registers nothing", async () => {
    const sent: Sent[] = [];
    const { of } = hearing(answering, sent, {
      subscribe: () =>
        Promise.reject(new DOMException("no", "NotAllowedError")),
    });
    of.arrive({ room: "asked" }, woken("available"));
    await settle();
    await of.tellDevice();
    expect(of.device).toEqual({
      at: "unchosen",
      said: "Notifications are turned off for this page, so this device is not told.",
    });
    expect(sent.some((one) => one.at.startsWith("POST"))).toBe(false);
  });

  it("says this device could not be set up where the browser cannot subscribe", async () => {
    const { of } = hearing(answering, [], {
      subscribe: () => Promise.reject(new Error("no worker")),
    });
    of.arrive({ room: "asked" }, woken("available"));
    await settle();
    await of.tellDevice();
    expect(of.device).toEqual({
      at: "unchosen",
      said: "This device could not be set up to be told just now.",
    });
  });

  it("passes a session turned away on", async () => {
    const { of, turned } = hearing(
      {
        ...answering,
        "POST /api/push-endpoints": {
          status: 401,
          body: refusedAs("NO_SESSION", "Sign in again."),
        },
      },
      [],
    );
    of.arrive({ room: "asked" }, woken("available"));
    await settle();
    await of.tellDevice();
    expect(turned).toHaveBeenCalled();
    expect(of.device).toEqual({ at: "sending" });
  });

  it("drops what asking came to once the member has gone elsewhere, and asks nothing unoffered", async () => {
    const sent: Sent[] = [];
    const { of } = hearing(answering, sent);
    await of.tellDevice();
    expect(sent).toEqual([]);
    of.arrive({ room: "asked" }, woken("available"));
    await settle();
    const asking = of.tellDevice();
    of.arrive({ room: "held" }, woken("available"));
    await asking;
    expect(of.device).toBeUndefined();
  });
});
