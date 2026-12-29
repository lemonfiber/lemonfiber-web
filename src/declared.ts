import { API_VERSION, CONTRACT_DIGEST } from "@lemonfiber/sdk-ts";

/**
 * What the built app declares about itself, as `scripts/declare.mjs` writes it
 * beside the app for the binary to read: the wire version the client speaks, and
 * the contract the client was generated from.
 */
export function declared(): string {
  return `${JSON.stringify({ api_version: API_VERSION, contract: CONTRACT_DIGEST }, null, 2)}\n`;
}
