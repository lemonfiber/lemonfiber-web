/**
 * The two slices of `fetch` the client asks for, the browser's
 * authenticator, and its push manager.
 *
 * Handed in from `main.ts` rather than reached for, so a screen and a test are
 * both given their transport instead of finding one — and the surface holds one
 * place where a request is made, which is what keeps it from growing a second.
 */
import type { Fetching, Sending } from "@lemonfiber/sdk-ts";
import type { Authenticating } from "./webauthn";
import type { Subscribing } from "./webpush";

/** One request, answered and closed. */
export const sending: Sending = (url, init) => fetch(url, init);

/** One request, held open. */
export const fetching: Fetching = (url, init) => fetch(url, init);

/** The authenticator `credentials` offers, where the browser has one. */
export function authenticatorOf(
  credentials: CredentialsContainer | undefined,
): Authenticating | undefined {
  if (credentials === undefined) return undefined;
  return {
    create: (options) => credentials.create(options),
    get: (options) => credentials.get(options),
  };
}

/** Settled once `registration`'s worker is active, or refused where it is never installed. */
async function active(registration: ServiceWorkerRegistration): Promise<void> {
  const coming = registration.installing ?? registration.waiting;
  if (coming === null) return;
  await new Promise<void>((settle, refuse) => {
    coming.addEventListener("statechange", () => {
      if (coming.state === "activated") settle();
      if (coming.state === "redundant") refuse(new Error("not installed"));
    });
  });
}

/**
 * The push manager of the surface's worker served at `worker`, where the
 * browser has service workers: the worker is registered, and once it is
 * active its push manager is subscribed.
 */
export function subscriberOf(
  workers: ServiceWorkerContainer | undefined,
  worker: string,
): Subscribing | undefined {
  if (workers === undefined) return undefined;
  return {
    subscribe: async (options) => {
      const registration = await workers.register(worker);
      await active(registration);
      const made = await registration.pushManager.subscribe(options);
      return made.toJSON();
    },
  };
}
