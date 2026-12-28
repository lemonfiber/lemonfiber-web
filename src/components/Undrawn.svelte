<script lang="ts">
  import type { Snippet } from "svelte";
  import Action from "./Action.svelte";
  import Value from "./Value.svelte";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** What is drawn, where it can be. */
    children: Snippet;
  }

  let { children }: Props = $props();
</script>

<!--
  A part of the page that stands or falls by itself. Where drawing it fails, it
  says so in its own place with a way to draw it again, and everything around it
  stays. What went wrong still reaches the browser's own console.
-->
<svelte:boundary
  onerror={(error) => {
    globalThis.reportError(error);
  }}
>
  {@render children()}
  {#snippet failed(_error, reset)}
    <div class="undrawn" role="alert">
      <Value state="unknown" absent={m.undrawn()} />
      <Action label={m.action_try_again()} onclick={reset} />
    </div>
  {/snippet}
</svelte:boundary>

<style>
  .undrawn {
    display: grid;
    gap: var(--sp-3);
    justify-items: start;
    padding: var(--sp-4) var(--panel-pad);
  }
</style>
