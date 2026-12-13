/**
 * A member told on this device: their browser registered as their own push
 * endpoint, asked of lemonfiber the way the member's surface asks it.
 *
 * The stack's public key answers a member's session only while browser waking
 * is on, so reading it is also what says whether this device can be offered.
 * The browser subscribes the surface's worker with it, and the subscription
 * is registered under a name drawn from its address, so asking again from the
 * same subscription names the same endpoint and is found already there.
 */
import { REFUSAL_CODES, type ByKind } from "@lemonfiber/sdk-ts";
import { heard, knocked, narrowed, type Answer } from "./member";
import { subscribed, type Subscribed, type Subscribing } from "./webpush";
import type { Reaching } from "./asking";

/** Where the stack's public key is read. */
const KEY = "/api/push-endpoints/key";

/** Where a push endpoint is registered. */
const ENDPOINTS = "/api/push-endpoints";

/** What a member's push endpoint is named from: lower-case hex digits of its address's digest. */
const NAMED_DIGITS = 16;

/** The refusal of a name another endpoint already holds, by the name the client package lists it under. */
const NAME_TAKEN = "PUSH_NAME_TAKEN";

/** The stack's public key, where this member may subscribe with it. */
export function keyFor(
  reaching: Reaching,
): Promise<Answer<ByKind["push-key"]["data"]>> {
  return heard(reaching, KEY, "push-key");
}

/** The name this device's endpoint is registered under, drawn from its address. */
export async function deviceName(endpoint: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(endpoint),
  );
  const hex = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `browser-${hex.slice(0, NAMED_DIGITS)}`;
}

/** What asking to be told on this device came to. */
export type Told =
  | Answer<true>
  | { readonly at: "unsubscribed"; readonly why: "declined" | "unanswered" };

/** Register `subscription` as the member's own endpoint, found there already where its name is taken. */
async function registered(
  reaching: Reaching,
  subscription: Subscribed,
): Promise<Answer<true>> {
  const came = await knocked(reaching, ENDPOINTS, {
    method: "POST",
    body: JSON.stringify({
      name: await deviceName(subscription.endpoint),
      ...subscription,
    }),
  });
  const code = came.at === "unanswered" ? came.problem.code : undefined;
  if (code !== undefined && REFUSAL_CODES[code].name === NAME_TAKEN) {
    return { at: "answered", value: true };
  }
  const answer = narrowed(came, "push-endpoint");
  return answer.at === "answered" ? { at: "answered", value: true } : answer;
}

/** This browser subscribed with the stack's public `key` and registered as the member's own. */
export async function toldHere(
  reaching: Reaching,
  subscribing: Subscribing,
  key: string,
): Promise<Told> {
  const made = await subscribed(subscribing, key);
  if (!made.ok) return { at: "unsubscribed", why: made.why };
  return registered(reaching, made.value);
}
