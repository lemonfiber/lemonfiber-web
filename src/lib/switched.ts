/**
 * The core's own on-and-off settings, as the core writes and reads them.
 *
 * Each is written `on` or `off`, and the core reads a value as on where it is
 * one of a few words once quotes and case are set aside.
 */

/** The value that switches one of the core's settings on. */
export const SWITCHED_ON = "on";

/** The value that switches one of the core's settings off. */
export const SWITCHED_OFF = "off";

/** Every value the core reads as on, once quotes and case are set aside. */
const READS_AS_ON: ReadonlySet<string> = new Set([
  SWITCHED_ON,
  "true",
  "yes",
  "1",
]);

/** Whether the core reads `value` as switched on. */
export function readsAsOn(value: string): boolean {
  return READS_AS_ON.has(value.replace(/^(["'])(.*)\1$/s, "$2").toLowerCase());
}
