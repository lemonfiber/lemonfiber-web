/**
 * Hexadecimal drawn from the browser's random source, which a page served
 * without encryption is given too.
 */

/** `bytes` random bytes, as twice as many hexadecimal characters. */
export function randomHex(bytes: number): string {
  const drawn = globalThis.crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(drawn, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}
