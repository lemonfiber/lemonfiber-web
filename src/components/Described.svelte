<script lang="ts">
  import type { Described } from "../lib/described";
  import { rowsOf } from "../lib/rows";

  interface Props {
    /** Each setting or value, with what it is for. */
    entries: readonly Described[];
  }

  let { entries }: Props = $props();
</script>

<!--
  Each setting or value beside what it is for, as text alone.
-->
{#if entries.length > 0}
  <dl class="described">
    {#each rowsOf(entries, (one) => one.name) as { key, row: one } (key)}
      <div class="entry">
        <dt>{one.name}</dt>
        <dd>{one.description}</dd>
      </div>
    {/each}
  </dl>
{/if}

<style>
  .described {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
    max-width: 76ch;
    font-size: var(--text-prose);
  }

  .entry {
    display: grid;
    gap: var(--sp-hair);
  }

  dt {
    font-weight: 600;
  }

  dd {
    margin: 0;
    color: var(--muted);
  }
</style>
