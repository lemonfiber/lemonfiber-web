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

  /** Draws it again, given with each failure. */
  let again!: () => void;
</script>

<!--
  A part of the page that stands or falls by itself. Where drawing it fails, it
  says so in its own place with a way to draw it again, and everything around it
  stays. What went wrong still reaches the browser's own console.
-->
<svelte:boundary
  onerror={(error: unknown, reset: () => void) => {
    again = reset;
    globalThis.reportError(error);
  }}
>
  {@render children()}
  {#snippet failed()}
    <div class="undrawn" role="alert">
      <Value state="unknown" absent={m.undrawn()} />
      <Action
        label={m.action_try_again()}
        onclick={() => {
          again();
        }}
      />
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
