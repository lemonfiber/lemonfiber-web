<script lang="ts">
  import type { Snippet } from "svelte";
  import Said from "../../components/Said.svelte";
  import StateMark from "../../components/StateMark.svelte";
  import type { GetsIn } from "../../lib/wayin";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** Whose account it is. */
    name: string;
    /** How they get in. */
    way: GetsIn;
    /** The control that gives them a new way in, where it is offered here. */
    renewing?: Snippet | undefined;
  }

  let { name, way, renewing }: Props = $props();
</script>

<!--
  How one person gets in, in the stack's words, with each moment it names and any
  lock on the account beneath. A new way in stands beside a one-time code, a link
  that ran out and an account with no password.
-->
<div class="way" role="group" aria-label={m.getsin_title({ name })}>
  <p class="lead">
    <StateMark state={way.state} />
    <span class="word"><Said text={way.lead} /></span>
  </p>
  {#if way.lines.length > 0}
    <ul>
      {#each way.lines as line, at (at)}
        <li><Said text={line} /></li>
      {/each}
    </ul>
  {/if}
  {#if renewing !== undefined}
    <div>{@render renewing()}</div>
  {/if}
</div>

<style>
  .way {
    display: grid;
    gap: var(--sp-2);
    max-width: 76ch;
    font-size: var(--text-prose);
    overflow-wrap: anywhere;
  }

  .lead {
    display: flex;
    align-items: center;
    gap: var(--sp-2);
    margin: 0;
    color: var(--ink);
  }

  .word {
    min-width: 0;
  }

  ul {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
    padding: 0;
    list-style: none;
    color: var(--muted);
  }
</style>
