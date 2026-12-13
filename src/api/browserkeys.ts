/**
 * This browser's key, asked of one running lemonfiber through the client
 * package and of the browser's own authenticator.
 *
 * Registering asks the core for a registration challenge, has the
 * authenticator make a key for the console's host with it, and registers what
 * the authenticator attested with a name and the operator password, which
 * travels in that one request's body and is kept by nothing here. Proving a
 * mint asks the core for a challenge for the device key, has the authenticator
 * assert over the digest of the mint it is for, and hands that assertion back
 * in place of the password. Importing authenticator metadata sends the file as
 * it was read, with the password.
 */
import {
  assertionChallenge,
  type BrowserProof,
  type ByKind,
  type Kind,
  type Mint,
  type Reading,
} from "@lemonfiber/sdk-ts";
import { opened, type Reaching } from "./asking";
import { asserted, made, type Authenticating } from "./webauthn";

/** The kind one device key just registered arrives under. */
export const REGISTERED = "device-key" satisfies Kind;

/** The kind a challenge for registering or for a mint arrives under. */
export const CHALLENGED = "device-challenge" satisfies Kind;

/** The kind an import of authenticator metadata arrives under. */
export const IMPORTED = "device-key-metadata" satisfies Kind;

/**
 * What asking came to: lemonfiber's answer, or the authenticator giving
 * nothing, or a mint no browser key can sign because a line of it holds a
 * line break.
 */
export type Keyed<T> =
  | Reading<T>
  | {
      readonly ok: false;
      readonly authenticator: "declined" | "unanswered" | "unsignable";
    };

/** This browser's key registered under `name` for the console reached at `host`. */
export async function registeringOf(
  reaching: Reaching,
  authenticating: Authenticating,
  host: string,
  name: string,
  password: string,
): Promise<Keyed<ByKind[typeof REGISTERED]["data"]>> {
  const client = opened(reaching);
  if (!client.ok) return client;
  const asked = await client.value.browserKeys.challenge();
  if (!asked.ok) return asked;
  const attested = await made(
    authenticating,
    host,
    asked.value.data.challenge,
    name,
  );
  if (!attested.ok) return { ok: false, authenticator: attested.why };
  const registered = await client.value.registerDeviceKey({
    name,
    attestation: attested.value,
    password,
  });
  return registered.ok
    ? { ok: true, value: registered.value.data }
    : registered;
}

/** The authenticator metadata file imported as it was read. */
export async function importingOf(
  reaching: Reaching,
  metadata: string,
  password: string,
): Promise<Reading<ByKind[typeof IMPORTED]["data"]>> {
  const client = opened(reaching);
  if (!client.ok) return client;
  const imported = await client.value.browserKeys.importMetadata({
    metadata,
    password,
  });
  return imported.ok ? { ok: true, value: imported.value.data } : imported;
}

/**
 * The proof that this browser's key, registered as `device` with
 * `credential`, stands for the operator in minting `mint`.
 */
export async function provingOf(
  reaching: Reaching,
  authenticating: Authenticating,
  host: string,
  device: { readonly name: string; readonly credential: string },
  mint: Mint,
  isClaim: boolean,
): Promise<Keyed<BrowserProof>> {
  const client = opened(reaching);
  if (!client.ok) return client;
  const challenged = await client.value.deviceKeyChallenge(device.name);
  if (!challenged.ok) return challenged;
  const { challenge }: ByKind[typeof CHALLENGED]["data"] =
    challenged.value.data;
  const digest = await assertionChallenge(mint, challenge, isClaim);
  if (digest === undefined) return { ok: false, authenticator: "unsignable" };
  const assertion = await asserted(
    authenticating,
    host,
    device.credential,
    digest,
  );
  if (!assertion.ok) return { ok: false, authenticator: assertion.why };
  return {
    ok: true,
    value: { device: device.name, challenge, assertion: assertion.value },
  };
}
