/**
 * What playing one title in this browser takes: the device it plays on, the
 * pass in the address lemonfiber answered, and when to ask for a new one.
 *
 * The address is lemonfiber's, at the household's front door, and it carries a
 * pass for that title and that member. It is played as it came. The
 * pass is read out of it only to hand it back for a new one before it lapses,
 * which keeps the same address good for longer.
 */
import type { Keeping } from "./keeping";
import { randomHex } from "./random";

/** The query parameter a pass travels in at the front door. */
export const PASS = "lfpass";

/** How long a pass is good for once it is issued or renewed. */
const LIFETIME_MS = 5 * 60 * 1000;

/** The soonest a pass is asked for again, however near this browser's clock says it lapses. */
const SOONEST_MS = 10 * 1000;

/** How many bytes this browser's device id is drawn from: 32 hexadecimal characters. */
const DEVICE_BYTES = 16;

/** The pass the address carries, or nothing where it carries none. */
export function passIn(address: string): string | undefined {
  try {
    return new URL(address).searchParams.get(PASS) ?? undefined;
  } catch {
    return undefined;
  }
}

/**
 * How long to wait before asking for a new pass: half the time this browser's
 * clock says is left, and never longer than half a pass's life, so a clock
 * that runs slow still asks in time and one that runs fast asks often.
 */
export function renewalIn(lapses: number, now: number): number {
  const left = lapses * 1000 - now;
  return Math.min(Math.max(left / 2, SOONEST_MS), LIFETIME_MS / 2);
}

/** Where this browser keeps the device id it plays on for one member. */
export function deviceAt(member: string): string {
  return `lemonfiber.device.${member}`;
}

/** A device id lemonfiber takes: eight to 64 letters, digits and hyphens. */
const DEVICE = /^[A-Za-z0-9-]{8,64}$/;

/**
 * The device id this browser plays on for `member`: the one it kept, or a new
 * one, kept where this browser keeps anything, so the media server sees one
 * device rather than a new one each time.
 */
export function deviceOf(keeping: Keeping | undefined, member: string): string {
  try {
    const kept = keeping?.getItem(deviceAt(member));
    if (kept !== null && kept !== undefined && DEVICE.test(kept)) return kept;
    const fresh = randomHex(DEVICE_BYTES);
    keeping?.setItem(deviceAt(member), fresh);
    return fresh;
  } catch {
    return randomHex(DEVICE_BYTES);
  }
}
