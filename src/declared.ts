import { API_VERSION } from "@lemonfiber/sdk-ts";

/**
 * What the built app declares about itself, as `scripts/declare.mjs` writes it
 * beside the app for the binary to read: the wire version the client speaks.
 */
export function declared(): string {
  return `${JSON.stringify({ api_version: API_VERSION }, null, 2)}\n`;
}
