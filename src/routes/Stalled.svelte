<script lang="ts">
  import type { Obstacle } from "../lib/obstacle";

  interface Props {
    /** What stands in the way of the act right now, or nothing where it works. */
    obstacle: Obstacle | undefined;
  }

  let { obstacle }: Props = $props();
</script>

<!--
  That one of a member's own acts is not working right now, beside where it is
  offered: lemonfiber's sentence for what is in the way, then what to do about
  it, both as it said them. Nothing is drawn while the act works, and the
  control it sits beside stays as it was, so trying again is never taken away.
-->
{#if obstacle !== undefined}
  <div class="stalled" role="note">
    <p class="line"><span class="word">{obstacle.said}</span></p>
    <p class="line"><span class="word">{obstacle.remedy}</span></p>
  </div>
{/if}

<style>
  .stalled {
    display: grid;
    gap: var(--sp-1);
    max-width: 62ch;
    margin: var(--sp-3) 0;
    padding: var(--sp-3) var(--sp-4);
    border-left: 0.1875rem solid var(--warn);
    border-radius: var(--r-sm);
    background: var(--warn-tint);
  }

  .stalled:first-child {
    margin-top: 0;
  }

  .line {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--text);
  }

  .word {
    /* Its own element so the interpolation is this node's only content. */
    display: contents;
  }
</style>
