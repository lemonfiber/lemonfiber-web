/**
 * The name a browser's own push endpoint is registered under, drawn from the
 * address its push service gave, so the page that registers it and the worker
 * that confirms its wakes name the same endpoint without keeping the name.
 */

/** How many lower-case hex digits of the address's digest the name carries. */
const NAMED_DIGITS = 16;

/** The name the endpoint at `endpoint` is registered under. */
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
