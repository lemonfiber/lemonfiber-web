/**
 * Every credential the stack holds, described without being disclosed, in lines
 * a reader can carry.
 *
 * The inventory names each credential with where it stands, who produced it,
 * whose it is, where its value lives, the setting it is recorded under and
 * everything that authenticates with it. It carries no value and has no field a
 * value could go in, so nothing here can draw one. Beside the credentials comes
 * lemonfiber's own account of what keeping them in files protects against and
 * what it does not, passed on as written. Each credential granted to a
 * third-party plugin names the plugin, what it was granted for and when; each
 * one a plugin asks for and is not granted names the plugin, its service that
 * asks and what for. A grant of the operator's own credential is said as
 * theirs, and where it waits, with why the plugin's service is not handed it.
 *
 * What lemonfiber writes into the inventory is its own and is passed through
 * unchanged. The words around it live in `messages/`.
 */
import { isGrantStanding } from "./decided";
import type { ByKind, Reading } from "@lemonfiber/sdk-ts";
import { stamped, whenOf } from "./instant";
import { listed } from "./listed";
import { carried, NONE_CALLED, whyWithheld, yours, type Called } from "./whose";
import * as m from "../paraglide/messages.js";

/** Every credential, and what storing them protects against. */
export type Inventory = ByKind["credentials"]["data"];

/** One credential, without its value. */
export type Held = Inventory["held"][number];

/** One credential granted to a third-party plugin, another service's or the operator's own. */
export type Granted = Inventory["grants"][number];

/** Where one credential stands, in a few words. */
export function wordOfState(state: Held["state"]): string {
  switch (state) {
    case "absent":
      return m.credential_absent();
    case "active":
      return m.credential_active();
    case "stale":
      return m.credential_stale();
    case "invalid":
      return m.credential_invalid();
    case "rotating":
      return m.credential_rotating();
    case "superseded":
      return m.credential_superseded();
    default:
      return m.credential_state_other();
  }
}

/** Who produced one credential, in a few words. */
export function wordOfMaker(origin: Held["origin"]): string {
  switch (origin) {
    case "operator":
      return m.credential_by_operator();
    case "service":
      return m.credential_by_service();
    case "lemonfiber":
      return m.credential_by_lemonfiber();
    default:
      return m.credential_by_other();
  }
}

/** Whose line one credential is, in a few words. */
export function wordOfOwner(from: Held["from"]): string {
  switch (from.origin) {
    case "bundled":
    case "operator":
      return m.credential_of_stack();
    case "plugin":
    case "overridden":
    case "orphaned":
      return m.credential_of_plugin({ named: from.named });
    case "unknown":
      return m.credential_of_unknown({ why: from.why });
    default:
      return m.credential_of_other();
  }
}

/** One credential, line by line, with no value among them. */
export function heldLines(one: Held): readonly string[] {
  const lines = [
    wordOfState(one.state),
    wordOfMaker(one.origin),
    wordOfOwner(one.from),
    m.credential_location({ location: one.location }),
    m.credential_setting({ setting: one.setting }),
    one.consumers.length === 0
      ? m.credential_unused()
      : m.credential_consumers({ consumers: listed(one.consumers) }),
  ];
  const { fingerprint, advisory } = one;
  if (fingerprint !== undefined && fingerprint !== null) {
    lines.push(m.credential_fingerprint({ fingerprint }));
  }
  if (advisory !== undefined && advisory !== null) lines.push(advisory);
  return lines;
}

/** Every grant of one credential, in the order the inventory lists them. */
export function grantsOf(
  one: Held,
  grants: readonly Granted[],
): readonly Granted[] {
  return grants.filter((grant) => grant.credential === one.setting);
}

/** Every grant of a credential the inventory lists nowhere else. */
export function strayGrants(inventory: Inventory): readonly Granted[] {
  const settings = new Set(inventory.held.map((one) => one.setting));
  return inventory.grants.filter((grant) => !settings.has(grant.credential));
}

/** What each credential `inventory` lists is called, by its setting. */
export function calledIn(inventory: Inventory): Called {
  return new Map(inventory.held.map((one) => [one.setting, one.name]));
}

/** What each credential is called, as far as `reading` answered. */
export function calledBy(reading: Reading<Inventory> | undefined): Called {
  return reading?.ok === true ? calledIn(reading.value) : NONE_CALLED;
}

/** Whether a grant waits to be given rather than being held. */
export function waits(grant: Granted): boolean {
  return grant.state === "waiting";
}

/** Each grant `reading` names waiting to be given, or none where it was not read. */
export function waitingIn(
  reading: Reading<Inventory> | undefined,
): readonly Granted[] {
  return reading?.ok === true ? reading.value.grants.filter(waits) : [];
}

/**
 * One credential a plugin asks for and is not granted, in a line: the plugin,
 * its service that asks or that the operator's own is handed to, where one
 * does, and what for; on its own, also the credential and whose it is.
 */
function waitingLine(grant: Granted, stray: boolean, called: Called): string {
  const said = { plugin: grant.plugin, capability: grant.for };
  const named = { ...said, carried: carried(grant, called) };
  const service = grant.asks;
  if (service === undefined || service === null) {
    return stray
      ? m.credential_waiting_stray(named)
      : m.credential_waiting(said);
  }
  if (yours(grant)) {
    return stray
      ? m.credential_waiting_stray_handed({ ...named, service })
      : m.credential_waiting_handed({ ...said, service });
  }
  return stray
    ? m.credential_waiting_stray_asked({ ...named, service })
    : m.credential_waiting_asked({ ...said, service });
}

/**
 * A grant that stands in a way this console has no word for, in a line that
 * says neither that the credential crosses nor that it waits.
 */
function unnamedLine(grant: Granted, called: Called): string {
  return m.credential_grant_other({
    plugin: grant.plugin,
    carried: carried(grant, called),
    capability: grant.for,
  });
}

/**
 * One grant beside the credential it crosses, line by line: the plugin it is
 * granted to, what for, and when it was approved; or the plugin waiting for
 * it, and where it is the operator's own, why the plugin's service is not
 * handed it.
 */
export function grantLines(grant: Granted, called: Called): readonly string[] {
  if (!isGrantStanding(grant.state)) return [unnamedLine(grant, called)];
  if (waits(grant)) {
    return [waitingLine(grant, false, called), ...whyWithheld(grant, called)];
  }
  const held = { plugin: grant.plugin, capability: grant.for };
  return [
    stamped(grant.at)
      ? m.credential_granted({ ...held, when: whenOf(grant.at) })
      : m.credential_granted_undated(held),
  ];
}

/**
 * One grant on its own, line by line, also naming the credential and whose it
 * is, and where the operator's own waits, why the plugin's service is not
 * handed it.
 */
export function strayGrantLines(
  grant: Granted,
  called: Called,
): readonly string[] {
  if (!isGrantStanding(grant.state)) return [unnamedLine(grant, called)];
  if (waits(grant)) {
    return [waitingLine(grant, true, called), ...whyWithheld(grant, called)];
  }
  const held = {
    carried: carried(grant, called),
    plugin: grant.plugin,
    capability: grant.for,
  };
  return [
    stamped(grant.at)
      ? m.credential_granted_stray({ ...held, when: whenOf(grant.at) })
      : m.credential_granted_stray_undated(held),
  ];
}
