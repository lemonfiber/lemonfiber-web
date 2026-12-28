<script lang="ts">
  import Action from "../components/Action.svelte";
  import Banner from "../components/Banner.svelte";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** Load the page again. */
    onagain: () => void;
  }

  let { onagain }: Props = $props();
</script>

<!--
  A screen whose code did not arrive: nothing answered, or lemonfiber was
  replaced since this page was opened and no longer holds the file it asks for.
  Loading the page again cures both, and keeps who is signed in.
-->
{#snippet again()}
  <Action label={m.action_try_again()} weight="firm" onclick={onagain} />
{/snippet}
<main class="unloaded" role="alert">
  <Banner
    tone="watch"
    lead={m.unloaded_lead()}
    prose={m.unloaded_prose()}
    actions={again}
  />
</main>

<style>
  .unloaded {
    max-width: 34rem;
    margin: 0 auto;
    padding: var(--sp-6) var(--sp-5);
  }
</style>
