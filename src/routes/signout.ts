/**
 * Signing out, handed down from what holds the sign-in to the header every
 * signed-in screen shares.
 */
import { getContext, setContext } from "svelte";

/** What it is held under. */
export const SIGN_OUT = Symbol("sign-out");

/** What signing out asks for. */
export type SigningOut = () => Promise<void>;

/** Hold signing out for everything drawn beneath. */
export function holdSignOut(signingOut: SigningOut): void {
  setContext(SIGN_OUT, signingOut);
}

/** Signing out, as held above, or nothing where nothing holds it. */
export function signOutHere(): SigningOut | undefined {
  return getContext<SigningOut | undefined>(SIGN_OUT);
}
