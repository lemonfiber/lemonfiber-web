/**
 * Whether each keyed list keeps every row under a key of its own.
 *
 * Two rows under one key stop Svelte drawing the list, and no answer promises
 * that it names no two rows alike: one service may stand in it twice, and one
 * check may give two findings. So a keyed `{#each}` is keyed by a row's place,
 * or drawn from `rowsOf` in `src/lib/rows.ts`, which gives every row its own.
 *
 * A part of a page that cannot be drawn all the same says so in its own place:
 * `Panel` and `Shell` draw what they hold inside `Undrawn`.
 */
import { parse } from "svelte/compiler";

/** Where each keyed list starts whose key two of its rows could share. */
export function sharedKeysIn(tree) {
  const found = [];
  const visit = (node) => {
    if (node === null || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const child of node) visit(child);
      return;
    }
    if (
      node.type === "EachBlock" &&
      node.key !== undefined &&
      node.key !== null
    ) {
      const byPlace =
        node.key.type === "Identifier" && node.key.name === node.index;
      const byRow = node.expression.callee?.name === "rowsOf";
      if (!byPlace && !byRow) found.push(node.start);
    }
    for (const [key, child] of Object.entries(node)) {
      if (key !== "metadata") visit(child);
    }
  };
  visit(tree);
  return found;
}

/** The rule, with what it must refuse and what it must let through. */
export const SHARED_KEYS = {
  rule: "a list whose rows could share a key",
  find: (markup) => sharedKeysIn(parse(markup, { modern: true }).fragment),
  refuses: [
    "{#each rows as row (row.id)}<p></p>{/each}",
    "{#each rows as row, at (row)}<p></p>{/each}",
    "{#if any}{#each rows as row (row)}<p></p>{/each}{/if}",
  ],
  allows: [
    "{#each rows as row, at (at)}<p></p>{/each}",
    "{#each rows as row}<p></p>{/each}",
    "{#each rowsOf(rows, (one) => one.id) as { key, row } (key)}<p></p>{/each}",
  ],
};
