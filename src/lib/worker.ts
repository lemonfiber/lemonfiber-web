/**
 * The surface's service worker: what it does when the stack wakes this
 * browser, and when the reader presses what it showed.
 *
 * Served from the surface's own origin. On a push it confirms the wake and
 * reads what it was sent to say from the core over that origin, with the wake
 * secret the browser holds as a cookie set at sign-in, and shows exactly that;
 * where nothing reads for it, as in a browser that keeps no such cookie, it
 * shows the household's one fixed sentence. On a press it opens the surface.
 * It handles no request and keeps nothing, and when to wake and what to say
 * are the core's.
 */
import {
  DEFAULT_TIMEOUT_MS,
  isKind,
  parse,
  type Sending,
} from "@lemonfiber/sdk-ts";
import * as m from "../paraglide/messages.js";
import { deviceName } from "./devicename";

/** Where a wake is confirmed. */
const WOKEN = "/api/actions/push-woken";

/** Where what one wake was sent to say is read. */
const WAKES = "/api/wakes/";

/** The header that says a wake is confirmed by the cookie, from the surface's own worker. */
const SESSION_HEADER = "X-Lemonfiber-Session";

/** What that header says. */
const BY_COOKIE = "cookie";

/** A push, or a press, the worker is told of and is kept alive for until it is handled. */
interface Waited {
  readonly waitUntil: (handled: Promise<unknown>) => void;
}

/** A push, carrying what the stack sealed to this browser. */
interface Pushed extends Waited {
  readonly data?: { readonly json: () => unknown } | null;
}

/** A press on what the worker showed. */
interface Pressed extends Waited {
  readonly notification: { readonly close: () => void };
}

/** This browser's subscription, as its push manager answers it. */
interface Subscription {
  readonly endpoint: string;
}

/** The slice of a service worker's global scope the worker uses. */
export interface Scope {
  readonly registration: {
    readonly scope: string;
    readonly showNotification: (
      title: string,
      options?: { readonly body: string },
    ) => Promise<void>;
    readonly pushManager: {
      readonly getSubscription: () => Promise<Subscription | null>;
    };
  };
  readonly clients: { readonly openWindow: (url: string) => Promise<unknown> };
  readonly addEventListener: {
    (type: "push", listener: (event: Pushed) => void): void;
    (type: "notificationclick", listener: (event: Pressed) => void): void;
  };
}

/** The surface's worker, and the one transport it asks the core through. */
interface Serving {
  readonly scope: Scope;
  readonly sending: Sending;
}

/** What one wake was sent to say. */
interface Said {
  readonly title: string;
  readonly says: string;
}

/** What a wake the stack sent carries: its id, and the name its endpoint was registered under where it says one. */
interface Sealed {
  readonly id: string;
  readonly name: string | undefined;
}

/** `value` where it is a string that is not empty. */
function filled(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

/** What a push carries, where it is a wake the stack sent. */
function sealedIn(pushed: Pushed): Sealed | undefined {
  try {
    const sealed: unknown = pushed.data?.json();
    if (typeof sealed !== "object" || sealed === null) return undefined;
    const { id, name } = sealed as {
      readonly id?: unknown;
      readonly name?: unknown;
    };
    const wake = filled(id);
    return wake === undefined ? undefined : { id: wake, name: filled(name) };
  } catch {
    return undefined;
  }
}

/** `path` on the surface's own origin. */
function on({ scope }: Serving, path: string): string {
  return new URL(path, scope.registration.scope).href;
}

/** The name this browser's endpoint was registered under: the one `sealed` carries, else the one drawn from its subscription. */
async function nameOf(
  serving: Serving,
  sealed: Sealed,
): Promise<string | undefined> {
  if (sealed.name !== undefined) return sealed.name;
  const subscription =
    await serving.scope.registration.pushManager.getSubscription();
  return subscription === null
    ? undefined
    : await deviceName(subscription.endpoint);
}

/** Confirm the wake `sealed` carries as this browser's own endpoint's, by the cookie. */
async function confirmed(serving: Serving, sealed: Sealed): Promise<void> {
  const name = await nameOf(serving, sealed);
  if (name === undefined) return;
  await serving.sending(on(serving, WOKEN), {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    headers: {
      "content-type": "application/json",
      [SESSION_HEADER]: BY_COOKIE,
    },
    body: JSON.stringify({ name, id: sealed.id }),
  });
}

/** What the wake `id` was sent to say, where the core answers this browser with it. */
async function said(serving: Serving, id: string): Promise<Said | undefined> {
  const answer = await serving.sending(
    on(serving, WAKES + encodeURIComponent(id)),
    {
      method: "GET",
      redirect: "error",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    },
  );
  if (!answer.ok) return undefined;
  const read = parse(await answer.text());
  if (!read.ok || !isKind(read.value, "wake")) return undefined;
  const { title, says } = read.value.data;
  return { title, says };
}

/** Confirm the wake a push carries and show what it said, or the household's sentence. */
async function woken(serving: Serving, pushed: Pushed): Promise<void> {
  const sealed = sealedIn(pushed);
  const read =
    sealed === undefined
      ? undefined
      : await Promise.allSettled([
          confirmed(serving, sealed),
          said(serving, sealed.id),
        ]).then(([, reading]) =>
          reading.status === "fulfilled" ? reading.value : undefined,
        );
  const shown = serving.scope.registration;
  await (read === undefined
    ? shown.showNotification(m.woke_said())
    : shown.showNotification(read.title, { body: read.says }));
}

/**
 * Have `scope` confirm and show each wake on a push, asking the core through
 * `sending`, and open the surface on a press.
 */
export function serve(scope: Scope, sending: Sending): void {
  const serving = { scope, sending };
  scope.addEventListener("push", (event) => {
    event.waitUntil(woken(serving, event));
  });
  scope.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const surface = new URL("/", scope.registration.scope).href;
    event.waitUntil(scope.clients.openWindow(surface));
  });
}
