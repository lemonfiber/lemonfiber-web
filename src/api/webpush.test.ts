import { describe, expect, it, vi } from "vitest";
import { subscribed, type Subscribing } from "./webpush";

/** The address the browser's push service gave. */
const endpoint = ["https:", "", "push.example.test", "one"].join("/");

/** The keys the browser wrote for the subscription. */
const keys = { p256dh: "cHVibGlj", auth: "c2VjcmV0" };

/** A subscription the browser wrote, with its address and keys. */
const written: PushSubscriptionJSON = { endpoint, keys };

describe("subscribing this browser", () => {
  it("asks for a subscription that shows every push, with the stack's key as bytes", async () => {
    const subscribe = vi.fn(() => Promise.resolve(written));
    const answer = await subscribed({ subscribe }, "aGk");
    expect(answer).toEqual({
      ok: true,
      value: {
        endpoint,
        p256dh: "cHVibGlj",
        auth: "c2VjcmV0",
      },
    });
    const [options] = subscribe.mock.calls[0] as unknown as [
      PushSubscriptionOptionsInit,
    ];
    expect(options.userVisibleOnly).toBe(true);
    expect([...(options.applicationServerKey as Uint8Array)]).toEqual([
      104, 105,
    ]);
  });

  it("gives nothing where the browser wrote no address or no keys", async () => {
    const without = async (json: PushSubscriptionJSON) =>
      subscribed({ subscribe: () => Promise.resolve(json) }, "aGk");
    expect(await without({ keys })).toEqual({
      ok: false,
      why: "unanswered",
    });
    expect(await without({ endpoint })).toEqual({
      ok: false,
      why: "unanswered",
    });
    expect(await without({ endpoint, keys: { p256dh: "a" } })).toEqual({
      ok: false,
      why: "unanswered",
    });
  });

  it("tells notifications turned down from a browser that could not subscribe", async () => {
    const refusing = (error: Error): Subscribing => ({
      subscribe: () => Promise.reject(error),
    });
    expect(
      await subscribed(
        refusing(new DOMException("no", "NotAllowedError")),
        "aGk",
      ),
    ).toEqual({ ok: false, why: "declined" });
    expect(
      await subscribed(refusing(new DOMException("no", "AbortError")), "aGk"),
    ).toEqual({ ok: false, why: "unanswered" });
  });
});
