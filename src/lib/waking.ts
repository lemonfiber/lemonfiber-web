/**
 * Whether the stack may wake a browser, as the settings read says.
 *
 * `LEMONFIBER_BROWSER_PUSH` is one of the core's own settings, switched on and
 * off like the others: the operator's value where one is recorded, otherwise
 * the core's default, read as on where the core reads it as on.
 */
import { readsAsOn } from "./switched";
import type { Values } from "./values";

/** The setting that lets the stack wake a browser through its vendor's push service. */
export const BROWSER_PUSH = "LEMONFIBER_BROWSER_PUSH";

/**
 * Whether browser waking is on, where the settings read names the setting.
 * Nothing where it does not.
 */
export function wakingOn(values: Values): boolean | undefined {
  const setting = values.settings.find((one) => one.name === BROWSER_PUSH);
  if (setting === undefined) return undefined;
  const held = setting.value ?? setting.default;
  return held !== undefined && held !== null && readsAsOn(held);
}
