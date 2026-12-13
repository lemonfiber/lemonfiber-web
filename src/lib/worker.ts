/**
 * The surface's service worker: what it does when the stack wakes this
 * browser, and when the reader presses what it showed.
 *
 * Served from the surface's own origin. On a push it shows the household's one
 * fixed sentence, and on a press it opens the surface. It handles no request
 * and keeps nothing, and when to wake and what to say are the core's.
 */
import * as m from "../paraglide/messages.js";

/** A push, or a press, the worker is told of and is kept alive for until it is handled. */
interface Waited {
  readonly waitUntil: (handled: Promise<unknown>) => void;
}

/** A press on what the worker showed. */
interface Pressed extends Waited {
  readonly notification: { readonly close: () => void };
}

/** The slice of a service worker's global scope the worker uses. */
export interface Scope {
  readonly registration: {
    readonly scope: string;
    readonly showNotification: (title: string) => Promise<void>;
  };
  readonly clients: { readonly openWindow: (url: string) => Promise<unknown> };
  readonly addEventListener: {
    (type: "push", listener: (event: Waited) => void): void;
    (type: "notificationclick", listener: (event: Pressed) => void): void;
  };
}

/** Have `scope` show the household's sentence on a push, and open the surface on a press. */
export function serve(scope: Scope): void {
  scope.addEventListener("push", (event) => {
    event.waitUntil(scope.registration.showNotification(m.woke_said()));
  });
  scope.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const surface = new URL("/", scope.registration.scope).href;
    event.waitUntil(scope.clients.openWindow(surface));
  });
}
