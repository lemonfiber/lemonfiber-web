<script lang="ts">
  import ToneMark from "./ToneMark.svelte";
  import type { Tone } from "../lib/state";

  interface Props {
    /** How badly this wants the operator. */
    tone: Tone;
    /**
     * Announced to a screen reader; `severityWord` gives the default one.
     * Left out where text beside the port already says the same thing, which
     * makes the tile decorative.
     */
    label?: string | undefined;
  }

  let { tone, label }: Props = $props();
</script>

<!--
  A fibre port on a faceplate. A row terminates one strand, and how full the
  tile is says how much it wants you.

  The mark inside is the severity's shape before it is a colour, so the tile
  survives greyscale. The tile replaces a coloured bar down the left edge,
  which says severity in colour and nothing else.
-->
<span
  class="port"
  class:watch={tone === "watch"}
  class:alarm={tone === "alarm"}
>
  <ToneMark {tone} {label} />
</span>

<style>
  .port {
    width: var(--ctl-h);
    height: var(--ctl-h);
    flex: none;
    position: relative;
    display: grid;
    place-items: center;
    border: 1.5px solid var(--line);
    border-radius: var(--r-md);
    background: var(--pith);
    color: var(--muted);
  }

  .port :global(.tone) {
    width: 1.0625rem;
    height: 1.0625rem;
    stroke-width: 1.6;
  }

  /* Filled, not outlined: the one that wants you is the only tile with weight,
     so a screen of calm ports reads as calm. */
  .watch {
    border-color: var(--fiber);
    background: var(--warn-tint);
    color: var(--fiber-deep);
  }

  .alarm {
    border-color: var(--alarm);
    background: var(--alarm);
    color: var(--paper);
  }
</style>
