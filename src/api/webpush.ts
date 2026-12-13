/**
 * This browser's push manager, asked to subscribe the surface's worker with
 * the stack's public key so the core can wake it.
 *
 * The browser's service workers are handed in from `main.ts` as a
 * `Subscribing`, so a screen and a test are both given the push manager rather
 * than finding one. A subscription is asked to show the reader every push it
 * delivers, which is what a browser lets a page subscribe to; what the browser
 * answers is passed on as it wrote it.
 */
import { bytesOf, failed, type Authenticated } from "./webauthn";

/** What this browser's push manager is asked through. */
export interface Subscribing {
  /** Subscribe the surface's worker, answered with the subscription as the browser writes it. */
  readonly subscribe: (
    options: PushSubscriptionOptionsInit,
  ) => Promise<PushSubscriptionJSON>;
}

/** A subscription, as an endpoint is registered with it. */
export interface Subscribed {
  /** The address the browser's push service gave. */
  readonly endpoint: string;
  /** The subscription's public key, in base64url. */
  readonly p256dh: string;
  /** The subscription's secret, in base64url. */
  readonly auth: string;
}

/** This browser subscribed with the stack's public `key`, given in base64url. */
export async function subscribed(
  subscribing: Subscribing,
  key: string,
): Promise<Authenticated<Subscribed>> {
  try {
    const { endpoint, keys } = await subscribing.subscribe({
      userVisibleOnly: true,
      applicationServerKey: bytesOf(key),
    });
    const p256dh = keys?.["p256dh"];
    const auth = keys?.["auth"];
    if (endpoint === undefined || p256dh === undefined || auth === undefined) {
      return { ok: false, why: "unanswered" };
    }
    return { ok: true, value: { endpoint, p256dh, auth } };
  } catch (error) {
    return { ok: false, why: failed(error) };
  }
}
