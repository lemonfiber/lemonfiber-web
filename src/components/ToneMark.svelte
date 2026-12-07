<script lang="ts">
  import type { Tone } from "../lib/state";

  interface Props {
    /** How badly the thing it sits beside wants the operator. */
    tone: Tone;
    /**
     * Announced to a screen reader. Left out where words beside the mark
     * already say the same thing, which makes it decorative.
     */
    label?: string | undefined;
  }

  let { tone, label }: Props = $props();
</script>

<!--
  The shape of a severity: a strand end for calm, a note for worth watching, a
  warning triangle for wanting you now. Wherever a colour follows a severity,
  this is drawn beside it, so the severity survives greyscale.

  It takes the ink of whatever it sits in. The colour is the caller's; the
  shape is the one thing this adds.

  A calm mark draws the strand seen end-on and claims nothing. A tick would say
  "checked, and true", which is more than calm knows.
-->
<svg class="tone" viewBox="0 0 24 24" aria-hidden="true">
  {#if tone === "calm"}
    <circle cx="12" cy="12" r="7" />
    <circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none" />
  {:else if tone === "watch"}
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5M12 8.2v.1" />
  {:else}
    <path d="M12 4.8 20.6 19.2H3.4Z" />
    <path d="M12 10.2v4M12 16.8v.1" />
  {/if}
</svg>
{#if label !== undefined}
  <span class="said">{label}</span>
{/if}

<style>
  .tone {
    width: 0.8125rem;
    height: 0.8125rem;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
