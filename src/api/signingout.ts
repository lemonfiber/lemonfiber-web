/**
 * Signing out of one running lemonfiber, through the client package.
 */
import type { ByKind, Kind, Reading } from "@lemonfiber/sdk-ts";
import { opened, type Reaching } from "./asking";

/** Whether the house was told this tab signed out, or could not be. */
export type Parting = "told" | "untold";

/** The kind signing out is answered under. */
export const SIGNED_OUT = "signed-out" satisfies Kind;

/** The session `reaching` carries, ended, answered with whether one this run held was. */
export async function signedOut(
  reaching: Reaching,
): Promise<Reading<ByKind[typeof SIGNED_OUT]["data"]>> {
  const client = opened(reaching);
  if (!client.ok) return client;
  const out = await client.value.signOut();
  return out.ok ? { ok: true, value: out.value.data } : out;
}
