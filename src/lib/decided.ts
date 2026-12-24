/**
 * Whether an act a reading offers can be agreed to, where a word the stack
 * sends decides what it does.
 *
 * Where the privileged shape a service would take, when a recipe runs, or
 * whose credential would cross is a word this console has no word for, the
 * value is shown and the act is not offered. Each list below is every word the
 * contract names, so a contract that adds one fails to compile until this
 * console is taught it.
 */
import type { GrantOwner } from "@lemonfiber/sdk-ts/contract";
import type { PluginRecipe, PluginTaking } from "./plugged";

/** Every privileged shape this console can name. */
const SHAPES = {
  "egress-guard": true,
  render: true,
} as const satisfies Record<PluginTaking["shape"], true>;

/** Every time a recipe can run that this console can name. */
const RUNS_ON = {
  demand: true,
  claim: true,
  install: true,
} as const satisfies Record<NonNullable<PluginRecipe["on"]>, true>;

/** Everyone whose credential this console can name. */
const OWNERS = {
  operator: true,
  service: true,
} as const satisfies Record<GrantOwner, true>;

/** Whether approving a service taking this shape can be offered. */
export function isTakingDecidable(taking: PluginTaking): boolean {
  return Object.hasOwn(SHAPES, taking.shape);
}

/** Whether agreeing to a recipe can be offered, by when it runs. */
export function isRecipeDecidable(recipe: PluginRecipe): boolean {
  return recipe.on === undefined || Object.hasOwn(RUNS_ON, recipe.on);
}

/** Whether approving a credential crossing can be offered, by whose it is. */
export function isOwnerDecidable(
  owner: GrantOwner | undefined | null,
): boolean {
  return owner === undefined || owner === null || Object.hasOwn(OWNERS, owner);
}

/** What a reading would have agreed to, as far as it decides the yes. */
interface Deciding {
  readonly taking: readonly PluginTaking[];
  readonly granting: readonly { readonly owner?: GrantOwner | null }[];
  readonly would: { readonly recipes?: readonly PluginRecipe[] | null };
}

/** Whether the yes to a reading can be offered, by every word deciding it. */
export function isDecidable(install: Deciding): boolean {
  return (
    install.taking.every(isTakingDecidable) &&
    install.granting.every((one) => isOwnerDecidable(one.owner)) &&
    (install.would.recipes ?? []).every(isRecipeDecidable)
  );
}
