<script lang="ts">
  import Code from "../../components/Code.svelte";
  import Command from "../../components/Command.svelte";
  import Said from "../../components/Said.svelte";
  import type { Passed } from "../../lib/passing";

  interface Props {
    /** Everything there is to pass on, in the order it is used. */
    passed: readonly Passed[];
  }

  let { passed }: Props = $props();
</script>

<!--
  What an invitation or a new way in gives the operator to pass on: each link,
  address or code whole, so one press selects it, with what to know of it and,
  for whatever opens at an address, the code that carries it.
-->
{#each passed as one, at (at)}
  <section class="pass">
    {#if one.text === undefined}
      <h4>{one.head}</h4>
    {:else}
      <Command label={one.head} text={one.text} />
    {/if}
    {#each one.lines as line, place (place)}
      <p><Said text={line} /></p>
    {/each}
    {#if one.text !== undefined && one.scanned !== undefined}
      <Code text={one.text} label={one.scanned} />
    {/if}
  </section>
{/each}

<style>
  .pass {
    display: grid;
    gap: var(--sp-2);
    max-width: 76ch;
    margin: var(--sp-3) 0 0;
    font-size: var(--text-prose);
    overflow-wrap: anywhere;
  }

  h4 {
    margin: 0;
    font-size: var(--text-note);
    font-weight: 600;
    color: var(--muted);
  }

  p {
    margin: 0;
    color: var(--muted);
  }
</style>
