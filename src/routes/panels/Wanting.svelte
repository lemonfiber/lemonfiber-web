<script lang="ts">
  import { secretsLeft } from "../../lib/leftwaiting";
  import { rowsOf } from "../../lib/rows";
  import type { Work } from "../../lib/work";
  import { entererHere } from "../enterers";
  import Entering from "./Entering.svelte";

  interface Props {
    /** The record drawn. */
    work: Work;
  }

  let { work }: Props = $props();

  const holding = entererHere();
  const enterer = $derived(holding());
</script>

<!--
  A box for each secret the work of this record left a service waiting for, so it
  is entered where the record names it. A secret entered since has none.
-->
{#if enterer !== undefined}
  {#each rowsOf(secretsLeft(work, enterer.work), (secret) => secret) as { key, row: secret } (key)}
    <Entering {secret} {enterer} />
  {/each}
{/if}
