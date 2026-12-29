/**
 * Whose credential a grant to a third-party plugin carries, in words a reader
 * can carry.
 *
 * A grant carries another service's credential, which `of` names, or the
 * operator's own, which has no `of`. A service's is said with that service,
 * named by the setting it is held under. The operator's own is said as theirs,
 * by the name the credentials read gives that setting, and never with a
 * service's name; where that read did not answer or does not list the setting,
 * the setting stands in for the name. Where it is the operator's own and the
 * plugin's service waits for it, why that service is not handed it is said
 * too.
 *
 * The words around what lemonfiber writes live in `messages/`.
 */
import type { GrantOwner } from "@lemonfiber/sdk-ts/contract";
import { said } from "./said";
import { isOwnerDecidable } from "./decided";
import * as m from "../paraglide/messages.js";

/** What the credentials read calls each credential, by the setting it is held under. */
export type Called = ReadonlyMap<string, string>;

/** Nothing read, so every credential is called by its setting. */
export const NONE_CALLED: Called = new Map();

/** A grant, as far as which credential it carries and whose that is. */
export interface Carrying {
  /** The setting the credential is held under. */
  readonly credential: string;
  /** Whose it is: a service's, or the operator's own. */
  readonly owner?: GrantOwner | undefined;
  /** The service whose credential it is; absent on the operator's own. */
  readonly of?: string | null;
}

/** Whether a grant carries the operator's own credential. */
export function yours(grant: Carrying): boolean {
  return grant.owner === "operator";
}

/** Whether two grants carry a credential of the same owner. */
export function sameOwner(one: Carrying, other: Carrying): boolean {
  return yours(one) === yours(other) && (yours(one) || one.of === other.of);
}

/**
 * The credential a grant carries and whose it is, in a phrase that fits
 * inside a sentence: a service's with that service, the operator's own as
 * theirs by what `called` names it.
 */
export function carried(grant: Carrying, called: Called): string {
  const { credential, of } = grant;
  if (grant.owner !== undefined && !isOwnerDecidable(grant.owner)) {
    return m.grant_carries_unrecognised({ credential });
  }
  if (yours(grant)) {
    return m.grant_carries_yours({
      credential: called.get(credential) ?? credential,
    });
  }
  return said(of)
    ? m.grant_carries({ credential, of })
    : m.grant_carries_unnamed({ credential });
}

/**
 * Why the plugin's service is not handed a credential that waits for a grant,
 * where it is the operator's own; nothing for a service's.
 */
export function whyWithheld(
  grant: Carrying & { readonly plugin: string },
  called: Called,
): readonly string[] {
  return yours(grant)
    ? [
        m.grant_why_yours({
          plugin: grant.plugin,
          carried: carried(grant, called),
        }),
      ]
    : [];
}
