<script lang="ts">
  import Said from "../../components/Said.svelte";

  interface Props {
    /** What agreeing would cost beyond the act itself, a line each. */
    lines: readonly string[];
  }

  let { lines }: Props = $props();
</script>

<!--
  What agreeing would cost beyond the act itself, above the yes. Where the
  stack says nothing of it, nothing is drawn.
-->
{#each lines as line, at (at)}
  <p><Said text={line} /></p>
{/each}

<style>
  p {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
    overflow-wrap: anywhere;
  }
</style>
