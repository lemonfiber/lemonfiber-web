/**
 * This browser's security key or platform authenticator, asked through
 * `WebAuthn` to make a key the console registers as a device key, and to
 * assert with it when a key is minted.
 *
 * The browser's `navigator.credentials` is handed in from `main.ts` as an
 * `Authenticating`, so a screen and a test are both given the authenticator
 * rather than finding one. What the core checks of a registration and an
 * assertion is asked for here: user verification required, an ES256 key, a
 * direct attestation and no key that is discoverable, and the relying party
 * the console's own host. What the authenticator writes is passed on in
 * base64url, unread.
 */
import {
  base64url,
  type BrowserProof,
  type Registering,
} from "@lemonfiber/sdk-ts";

/** What a browser's assertion is sent as. */
type DeviceKeyAssertion = BrowserProof["assertion"];

/** What a browser's registration is sent with. */
export type Attested = Extract<
  Registering["attestation"],
  { platform: "webauthn" }
>;

/** The slice of `navigator.credentials` this needs, so a test can supply its own. */
export interface Authenticating {
  readonly create: (
    options: CredentialCreationOptions,
  ) => Promise<Credential | null>;
  readonly get: (
    options: CredentialRequestOptions,
  ) => Promise<Credential | null>;
}

/** The only key the core takes: ECDSA P-256 over SHA-256. */
const ES256 = -7;

/** How long the authenticator is waited on, in milliseconds: the challenge's minute. */
const WAITED_MS = 60_000;

/** How many random bytes name the operator to the authenticator. */
const USER_ID_BYTES = 16;

/** What asking the authenticator came to. */
export type Authenticated<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly why: "declined" | "unanswered" };

/** Bytes a base64url text spells. */
export function bytesOf(text: string): Uint8Array<ArrayBuffer> {
  const padded = text.replaceAll("-", "+").replaceAll("_", "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (letter) => Number(letter.codePointAt(0)));
}

/** Bytes an authenticator answered with, written as the core reads them. */
function written(buffer: ArrayBuffer): string {
  return base64url(new Uint8Array(buffer));
}

/** Whether what the browser answered is a public-key credential. */
function publicKey(
  credential: Credential | null,
): credential is PublicKeyCredential {
  return credential?.type === "public-key";
}

/** Why the browser gave nothing: the reader turned it down, or it could not answer. */
export function failed(error: unknown): "declined" | "unanswered" {
  return error instanceof DOMException && error.name === "NotAllowedError"
    ? "declined"
    : "unanswered";
}

/**
 * A key made for the console reached at `host`, with the core's registration
 * `challenge`, as its attestation is registered.
 */
export async function made(
  authenticating: Authenticating,
  host: string,
  challenge: string,
  name: string,
): Promise<Authenticated<Attested>> {
  try {
    const credential = await authenticating.create({
      publicKey: {
        challenge: bytesOf(challenge),
        rp: { id: host, name: "lemonfiber" },
        user: {
          id: crypto.getRandomValues(new Uint8Array(USER_ID_BYTES)),
          name,
          displayName: name,
        },
        pubKeyCredParams: [{ type: "public-key", alg: ES256 }],
        attestation: "direct",
        authenticatorSelection: {
          userVerification: "required",
          residentKey: "discouraged",
        },
        timeout: WAITED_MS,
      },
    });
    if (!publicKey(credential)) {
      return { ok: false, why: "declined" };
    }
    const response = credential.response as AuthenticatorAttestationResponse;
    return {
      ok: true,
      value: {
        platform: "webauthn",
        attestation_object: written(response.attestationObject),
        client_data: written(response.clientDataJSON),
      },
    };
  } catch (error) {
    return { ok: false, why: failed(error) };
  }
}

/**
 * An assertion over `digest` with the key the browser registered as
 * `credential`, for the console reached at `host`.
 */
export async function asserted(
  authenticating: Authenticating,
  host: string,
  credential: string,
  digest: Uint8Array,
): Promise<Authenticated<DeviceKeyAssertion>> {
  try {
    const answered = await authenticating.get({
      publicKey: {
        challenge: new Uint8Array(digest),
        rpId: host,
        allowCredentials: [{ type: "public-key", id: bytesOf(credential) }],
        userVerification: "required",
        timeout: WAITED_MS,
      },
    });
    if (!publicKey(answered)) {
      return { ok: false, why: "declined" };
    }
    const response = answered.response as AuthenticatorAssertionResponse;
    return {
      ok: true,
      value: {
        authenticator_data: written(response.authenticatorData),
        client_data: written(response.clientDataJSON),
        signature: written(response.signature),
      },
    };
  } catch (error) {
    return { ok: false, why: failed(error) };
  }
}
