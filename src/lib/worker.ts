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

/** The id a push carries, where it is a wake the stack sent. */
function idOf(pushed: Pushed): string | undefined {
  try {
    const sealed: unknown = pushed.data?.json();
    if (typeof sealed !== "object" || sealed === null) return undefined;
    const id = (sealed as { readonly id?: unknown }).id;
    return typeof id === "string" && id !== "" ? id : undefined;
  } catch {
    return undefined;
  }
}

/** `path` on the surface's own origin. */
function on({ scope }: Serving, path: string): string {
  return new URL(path, scope.registration.scope).href;
}

/** Confirm the wake `id` as this browser's own endpoint's, by the cookie. */
async function confirmed(serving: Serving, id: string): Promise<void> {
  const subscription =
    await serving.scope.registration.pushManager.getSubscription();
  if (subscription === null) return;
  await serving.sending(on(serving, WOKEN), {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    headers: {
      "content-type": "application/json",
      [SESSION_HEADER]: BY_COOKIE,
    },
    body: JSON.stringify({
      name: await deviceName(subscription.endpoint),
      id,
    }),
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
  const id = idOf(pushed);
  const read =
    id === undefined
      ? undefined
      : await Promise.allSettled([
          confirmed(serving, id),
          said(serving, id),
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
