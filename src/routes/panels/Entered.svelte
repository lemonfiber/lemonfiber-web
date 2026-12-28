<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import type { Enterer } from "../../lib/entering";
  import { readingOf, titleOfDoing } from "../../lib/work";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** What entering a secret asked for, and what came of it. */
    enterer: Enterer;
  }

  let { enterer }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();
</script>

<!--
  What each secret entered came to: the secret, whose it is, whether a value
  is held now and what it restarted or started, or why it was refused. A
  record names the secret and never the value it was entered with.
-->
<div
  class={["entered", { parted: enterer.work.length > 0 }]}
  role="status"
  aria-label={m.secret_entered()}
>
  {#each rowsOf(enterer.work, (one) => one.id) as { key, row: one } (key)}
    {const said = $derived(readingOf(one))}
    {#snippet dropping()}
      <Action
        label={m.action_hide_record()}
        onclick={() => {
          enterer.ondrop(one.id);
        }}
      />
    {/snippet}
    <Item
      state={said.state}
      eyebrow={said.eyebrow}
      title={titleOfDoing(one.doing, one.scoped)}
      prose={said.prose}
      lines={besideOf(one, telling)}
      actions={dropping}
    />
  {/each}
</div>

<style>
  .entered {
    display: grid;
  }

  .parted {
    border-top: 1px solid var(--line);
  }
</style>
