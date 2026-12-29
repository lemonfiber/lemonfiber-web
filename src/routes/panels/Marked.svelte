<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Tag from "../../components/Tag.svelte";
  import { markLines, markTag } from "../../lib/marked";
  import { marksHere } from "../marking";

  interface Props {
    /** The service listed, by its id. */
    service: string;
    /** What the list calls it. */
    name: string;
  }

  let { service, name }: Props = $props();

  const marks = marksHere();
  const mark = $derived(marks(service));
</script>

<!--
  The mark a proof that did not hold left on a service, under that service
  wherever it is listed: how it stands, in a tag, and then the whole of the
  mark, line by line. Nothing where the service carries none.
-->
{#if mark !== undefined}
  <div class="marked">
    <Tag label={markTag(mark)} tone="watch" />
    <ul class="lines">
      {#each markLines(mark, name) as line, at (at)}
        <li><Said text={line} /></li>
      {/each}
    </ul>
  </div>
{/if}

<style>
  .marked {
    display: grid;
    gap: var(--sp-1);
    justify-items: start;
    max-width: 76ch;
  }

  .lines {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-prose);
    color: var(--muted);
    overflow-wrap: anywhere;
  }
</style>
