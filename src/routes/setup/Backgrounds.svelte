<script lang="ts">
  import Command from "../../components/Command.svelte";
  import Said from "../../components/Said.svelte";
  import {
    backgroundLine,
    installingOf,
    lackingOf,
    unmetOf,
    type Background,
  } from "../../lib/background";
  import { rowsOf } from "../../lib/rows";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** What setup handed to this machine to run in the background. */
    background: readonly Background[];
  }

  let { background }: Props = $props();
</script>

<!--
  What setup handed to this machine to run in the background, and where each
  stands. One whose answer could not be carried out says why and that setup itself
  is done, and one that is not installed says what does not happen without it. Either
  gives the command that installs it, to be copied whole, save one that is still
  installed after a no.
-->
{#if background.length > 0}
  <ul class="background" aria-label={m.wizard_background_said()}>
    {#each rowsOf(background, (one) => one.name) as { key, row: one } (key)}
      {const unmet = $derived(unmetOf(one))}
      {const lacking = $derived(lackingOf(one))}
      {const command = $derived(installingOf(one))}
      <li>
        <p><Said text={backgroundLine(one)} /></p>
        {#if unmet !== undefined}
          <p><Said text={unmet.said} /></p>
          <p><Said text={unmet.why} /></p>
        {/if}
        {#if lacking !== undefined}
          <p><Said text={lacking} /></p>
        {/if}
        {#if command !== undefined}
          <Command label={m.wizard_background_command()} text={command} />
        {/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .background {
    display: grid;
    gap: var(--sp-3);
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-prose);
    color: var(--muted);
  }

  li {
    display: grid;
    gap: var(--sp-1);
  }

  p {
    margin: 0;
  }
</style>
