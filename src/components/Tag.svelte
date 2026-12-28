<script lang="ts">
  import StateMark from "./StateMark.svelte";
  import ToneMark from "./ToneMark.svelte";
  import type { State, Tone } from "../lib/state";

  interface Props {
    /** The words on it. */
    label: string;
    /**
     * The ground it takes. Left out for a tag that carries no severity at all
     * — a plain label, which is a third of the tags on the screen.
     */
    tone?: Tone | undefined;
    /**
     * The state the tag stands for, recorded on the element and drawn as its
     * mark. A tag naming a thing rather than a state has none, and the two are
     * set apart: a plain ground can carry a state, and a tinted one can carry
     * none.
     */
    state?: State | undefined;
    /**
     * Lets the words wrap. For a tag in a column narrower than the words it
     * carries, which would otherwise run out of the column.
     */
    wraps?: boolean | undefined;
  }

  let { label, tone, state, wraps = false }: Props = $props();
</script>

<!--
  Squared, not a pill: it labels rather than badges. The mark carries the
  colour; the ground stays quiet, so eight working services read as calm and
  the one that wants you is the only thing with weight.

  A calm tag is drawn as a plain one for that reason. Colour says which state;
  weight says whether it wants you, and a working service wants nothing.

  A tag carrying a state draws that state's mark, and one carrying only a
  severity that wants something draws the severity's, so no tag tells either
  by its colour alone. A state's mark is announced by the tag's own words; a
  severity's is left to the words beside it.
-->
<span
  class={[
    "tag",
    {
      bare: tone === undefined,
      watch: tone === "watch",
      alarm: tone === "alarm",
      wraps,
    },
  ]}
  data-state={state}
>
  {#if state !== undefined}
    <StateMark {state} {label} />
  {:else if tone !== undefined && tone !== "calm"}
    <ToneMark {tone} />
  {/if}
  <span class="word">{label}</span>
</span>

<style>
  .word {
    /* Its own element so the interpolation is this node's only content: a lone
       interpolation compiles to a direct text node, one with siblings compiles
       to a `?? ''` fallback that is unreachable and so uncoverable. */
    display: contents;
  }

  .tag {
    display: inline-flex;
    align-items: center;
    gap: var(--sp-tight);
    padding: 0.125rem 0.4375rem;
    border: 1px solid var(--line);
    border-radius: var(--r-sm);
    background: var(--pith);
    color: var(--muted);
    font-size: var(--text-tag);
    font-weight: 500;
    white-space: nowrap;
  }

  .wraps {
    max-width: 100%;
    white-space: normal;
  }

  /* No severity behind it, so it takes no ground either: it names a thing, and
     a filled ground would lend a plain label the weight of a state. */
  .bare {
    background: transparent;
  }

  .watch {
    border-color: var(--fiber);
    color: var(--fiber-deep);
    background: var(--warn-tint);
  }

  .alarm {
    border-color: var(--alarm);
    color: var(--alarm);
    background: var(--alarm-tint);
  }
</style>
