<script lang="ts">
  import Said from "../../components/Said.svelte";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** What agreeing would take from the outside watcher, or nothing. */
    text: string | undefined;
  }

  let { text }: Props = $props();

  const headingId = $props.id();
</script>

<!--
  What agreeing would take from the outside watcher, in lemonfiber's words and
  above the yes: the history of a monitor that goes cannot be brought back.
  Where nothing would go, nothing is drawn.
-->
{#if text !== undefined}
  <section class="loss" aria-labelledby={headingId}>
    <h4 id={headingId}>{m.loss_title()}</h4>
    <p><Said {text} /></p>
  </section>
{/if}

<style>
  .loss {
    display: grid;
    gap: var(--sp-2);
    max-width: 76ch;
    margin: var(--sp-3) 0 0;
    font-size: var(--text-prose);
    overflow-wrap: anywhere;
  }

  h4 {
    margin: 0;
    font-size: var(--text-prose);
    font-weight: 600;
  }

  p {
    margin: 0;
    color: var(--muted);
  }
</style>
