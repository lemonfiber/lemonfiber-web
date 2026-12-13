/**
 * This browser woken by the stack, asked of one running lemonfiber through
 * the client package and of the browser's own push manager.
 *
 * The stack's public key is read, the browser subscribes the surface's worker
 * with it, and the subscription is registered as a push endpoint under the
 * name given. The answer carries the endpoint's host and fingerprint, never
 * its whole address, and the note that a wake sent to a browser leaves the
 * self-hosted posture through its vendor.
 */
import type { ByKind, Kind, Reading } from "@lemonfiber/sdk-ts";
import { opened, type Reaching } from "./asking";
import { subscribed, type Subscribing } from "./webpush";

/** The kind one push endpoint just registered arrives under. */
export const REGISTERED = "push-endpoint" satisfies Kind;

/** The kind the stack's public key arrives under. */
export const KEYED = "push-key" satisfies Kind;

/** What waking asked for came to: lemonfiber's answer, or the browser giving nothing. */
export type Waked =
  | Reading<ByKind[typeof REGISTERED]["data"]>
  | { readonly ok: false; readonly subscriber: "declined" | "unanswered" };

/** This browser subscribed with the stack's public key, and registered under `name`. */
export async function wakingOf(
  reaching: Reaching,
  subscribing: Subscribing,
  name: string,
): Promise<Waked> {
  const client = opened(reaching);
  if (!client.ok) return client;
  const key = await client.value.pushEndpoints.key();
  if (!key.ok) return key;
  const made = await subscribed(subscribing, key.value.data.public_key);
  if (!made.ok) return { ok: false, subscriber: made.why };
  const registered = await client.value.pushEndpoints.register({
    name,
    ...made.value,
  });
  return registered.ok
    ? { ok: true, value: registered.value.data }
    : registered;
}
