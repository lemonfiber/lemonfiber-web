<script lang="ts">
  import Command from "./Command.svelte";
  import Said from "./Said.svelte";
  import type { Left } from "../lib/aftermath";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** Each thing left behind. */
    left: readonly Left[];
  }

  let { left }: Props = $props();
</script>

<!--
  What an act that went through leaves behind it: each thing with why, what to do
  about it, and the command that does it, to be copied whole. Where nothing is left, nothing is drawn.
-->
{#if left.length > 0}
  <ul class="left" aria-label={m.left_heading()}>
    {#each left as one, at (at)}
      <li>
        <p><Said text={one.said} /></p>
        {#if one.command === undefined}
          <p class="act"><Said text={one.act} /></p>
        {:else}
          <Command label={one.act} text={one.command} />
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .left {
    display: grid;
    gap: var(--sp-3);
    margin: var(--sp-2) 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-prose);
    color: var(--ink);
    max-width: 76ch;
    overflow-wrap: anywhere;
  }

  li {
    display: grid;
    gap: var(--sp-1);
  }

  p {
    margin: 0;
  }

  .act {
    color: var(--muted);
  }
</style>
