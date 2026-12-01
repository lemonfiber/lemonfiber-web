/**
 * Live TV as a member reads it: the channels lemonfiber lists for them, each
 * with what is on it now, and the guide to them.
 *
 * Both are lemonfiber's answer and nothing else. A channel or a programme the
 * member may not watch is never here to be hidden: the read leaves the channel
 * out, and leaves the programme out as a gap. The guide reaches as far as the
 * read says it does and no further, and nothing here decides a window of its
 * own.
 */
import type { ByKind } from "@lemonfiber/sdk-ts";
import type { Instant } from "@lemonfiber/sdk-ts/contract";
import * as m from "../paraglide/messages.js";

/** The live TV channels a member may watch, as the channels read answers them. */
export type Channels = ByKind["channels"]["data"];

/** One channel a member may watch. */
export type Channel = Channels["channels"][number];

/** The guide a member reads, as the guide read answers it. */
export type Guide = ByKind["guide"]["data"];

/** One channel in a member's guide. */
export type Guided = Guide["channels"][number];

/** One programme in a channel's guide. */
export type Airing = Guided["programmes"][number];

/** One stretch of a channel's guide: a programme, or a gap where one was left out. */
export type Slot =
  | {
      readonly at: "airing";
      readonly starts: Instant;
      readonly ends: Instant;
      readonly title: string;
      readonly certificate: string | undefined;
    }
  | { readonly at: "gap"; readonly starts: Instant; readonly ends: Instant };

/**
 * The channels to show a member: every one the read listed, or none where it
 * listed none or was not answered, so live TV is drawn only where there is a
 * channel to watch.
 */
export function listedOf(channels: Channels | undefined): readonly Channel[] {
  return channels?.channels ?? [];
}

/** What is on a channel now, in household words. */
export function nowOf(channel: Channel): string {
  const now = channel.now ?? undefined;
  if (now === undefined) return m.member_live_nothing_now();
  const certificate = now.certificate ?? undefined;
  return certificate === undefined
    ? m.member_live_now({ title: now.title })
    : m.member_live_now_rated({ title: now.title, certificate });
}

/**
 * A channel's guide from `now`, in the order its programmes start: each
 * programme the read gave, and a gap wherever it left one out, up to the end
 * the read gives and never past it.
 */
export function slotsOf(guided: Guided, now: Instant): readonly Slot[] {
  const until = guided.guide_until ?? undefined;
  const airings = guided.programmes
    .filter((one) => until === undefined || one.starts < until)
    .sort((one, other) => one.starts - other.starts);
  const slots: Slot[] = [];
  let reached = now;
  for (const one of airings) {
    if (one.starts > reached)
      slots.push({ at: "gap", starts: reached, ends: one.starts });
    slots.push({
      at: "airing",
      starts: one.starts,
      ends: one.ends,
      title: one.title,
      certificate: one.certificate ?? undefined,
    });
    reached = Math.max(reached, one.ends);
  }
  if (until !== undefined && until > reached)
    slots.push({ at: "gap", starts: reached, ends: until });
  return slots;
}
