/**
 * The plugins on this machine, in lines a reader can carry.
 *
 * Each installed plugin is named the way its author names it, or by the id it
 * is installed under where its record carries no name. Its lines say what it
 * does in its author's words, the version installed, the source it came from
 * and the commit that source resolved to, what signed it, when it went on,
 * the services it placed and the capabilities they fill, each credential it
 * was granted, with when, and each it waits for: declined at its install, or
 * of a service an ask of it came to reach after, which the credentials read
 * names. A credential of another service is said with that service, and the
 * operator's own as theirs. Where the reading
 * asked each plugin's source whether it still answers, that is said too: a
 * source that has gone leaves the plugin running as it was installed, and
 * takes away the way to a newer version. Every capability the operator chose
 * one of a plugin's services to fill in place of the stack's own is named
 * under the plugins.
 *
 * What lemonfiber writes into the reading is its own and is passed through
 * unchanged. The words around it live in `messages/`.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Granted } from "./credentials";
import { stamped, whenOf } from "./instant";
import { listed } from "./listed";
import { said } from "./said";
import {
  carried,
  NONE_CALLED,
  sameOwner,
  whyWithheld,
  yours,
  type Called,
} from "./whose";
import { markedFirst, markLines } from "./marked";
import * as m from "../paraglide/messages.js";

/** The plugins on this machine, and what they fill. */
export type Plugins = ByKind["plugins"]["data"];

/** One installed plugin, as its install settled it. */
export type Installed = Plugins["installed"][number];

/** Whether one plugin's source still answers. */
export type Source = NonNullable<Plugins["sources"]>[number];

/** A credential the operator granted a plugin, a service's or their own. */
type Grant = NonNullable<Installed["granted"]>[number];

/** A capability one of a plugin's services fills, by the operator's choice. */
export type Substituted = NonNullable<Plugins["substituted"]>[number];

/** What a plugin is called, for a person to read. */
export function nameOf(plugin: Installed): string {
  const { name } = plugin;
  return name === undefined || name === null || name === ""
    ? plugin.plugin
    : name;
}

/** Whether one plugin's source still answers, in a sentence. */
export function sourceLine(source: Source): string {
  const { standing } = source;
  switch (standing.standing) {
    case "reachable":
      return m.plugin_source_reachable({ from: source.from });
    case "unreachable":
      return m.plugin_source_unreachable({
        from: source.from,
        why: standing.why,
      });
    case "unasked":
      return m.plugin_source_unasked({ why: standing.why });
    default:
      return m.plugin_source_other({ from: source.from });
  }
}

/** Where one plugin came from and what vouches for it, line by line. */
function originLines(plugin: Installed): readonly string[] {
  const { from, revision, signed, installed_at: at } = plugin;
  const lines: string[] = [];
  lines.push(said(from) ? m.plugin_from({ from }) : m.plugin_from_unrecorded());
  if (said(revision)) lines.push(m.plugin_revision({ revision }));
  if (said(signed)) lines.push(m.plugin_signed({ signed }));
  if (stamped(at)) lines.push(m.plugin_installed_at({ when: whenOf(at) }));
  return lines;
}

/** What one plugin runs and what it fills, line by line. */
function placedLines(plugin: Installed): readonly string[] {
  const services = plugin.services.map((placed) => placed.service);
  const provides = plugin.provides ?? [];
  return [
    services.length === 0
      ? m.plugin_places_nothing()
      : m.plugin_places({ services: listed(services) }),
    provides.length === 0
      ? m.plugin_fills_nothing()
      : m.plugin_fills({ capabilities: listed(provides) }),
  ];
}

/**
 * One installed plugin, line by line: what it does, the version installed,
 * where it came from, what it runs and fills, each mark a proof that did not
 * hold left on one of its services, those left running first, each grant it
 * holds, each one declined, each other credential `waiting` names it waiting
 * for, the operator's own said as theirs by what `called` names it and, where
 * one is declined or waits, with why its service is not handed it, and
 * whether its source still answers where the reading asked.
 */
export function installedLines(
  plugin: Installed,
  sources: readonly Source[],
  waiting: readonly Granted[] | undefined = [],
  called: Called = NONE_CALLED,
): readonly string[] {
  const { description } = plugin;
  const source = sources.find((one) => one.plugin === plugin.plugin);
  const declined = plugin.declined ?? [];
  const named = { plugin: nameOf(plugin) };
  return [
    ...(said(description) ? [description] : []),
    m.plugin_version({ version: plugin.version }),
    ...originLines(plugin),
    ...placedLines(plugin),
    ...markedFirst(plugin.marked ?? []).flatMap((mark) => markLines(mark)),
    ...(plugin.granted ?? []).map((grant) => grantedLine(grant, called)),
    ...declined.flatMap((grant) => [
      declinedLine(grant, called),
      ...whyWithheld({ ...grant, ...named }, called),
    ]),
    ...waiting
      .filter(
        (grant) =>
          grant.plugin === plugin.plugin &&
          !declined.some((one) => sameAsk(one, grant)),
      )
      .flatMap((grant) => [
        waitingLine(grant, called),
        ...whyWithheld({ ...grant, ...named }, called),
      ]),
    ...(source === undefined ? [] : [sourceLine(source)]),
  ];
}

/** Whether a declined credential and a waiting one are the same ask. */
function sameAsk(declined: Grant, waiting: Granted): boolean {
  return (
    declined.credential === waiting.credential &&
    sameOwner(declined, waiting) &&
    declined.for === waiting.for
  );
}

/**
 * One credential the plugin waits for, in a line: whose it is, its service
 * that asks or that the operator's own is handed to, where one does, and
 * where it is granted.
 */
function waitingLine(grant: Granted, called: Called): string {
  const named = { carried: carried(grant, called), capability: grant.for };
  const service = grant.asks;
  if (service === undefined || service === null) {
    return m.plugin_waiting(named);
  }
  return yours(grant)
    ? m.plugin_waiting_handed({ ...named, service })
    : m.plugin_waiting_asked({ ...named, service });
}

/** One credential the plugin holds, in a line naming whose it is. */
function grantedLine(grant: Grant, called: Called): string {
  const held = { carried: carried(grant, called), capability: grant.for };
  return stamped(grant.at)
    ? m.plugin_granted({ ...held, when: whenOf(grant.at) })
    : m.plugin_granted_unapproved(held);
}

/**
 * One credential the operator declined to grant the plugin, in a line naming
 * whose it is, and where it is granted after all.
 */
function declinedLine(grant: Grant, called: Called): string {
  return m.plugin_declined({
    carried: carried(grant, called),
    capability: grant.for,
  });
}

/** A capability a plugin's service fills by the operator's choice. */
export function substitutedLine(one: Substituted): string {
  return m.plugin_substituted({
    capability: one.capability,
    service: one.service,
    plugin: one.plugin,
  });
}
