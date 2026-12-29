<script lang="ts">
  import Said from "./Said.svelte";
  import type { Snippet } from "svelte";
  import Behind from "./Behind.svelte";
  import Code from "./Code.svelte";
  import Port from "./Port.svelte";
  import StateMark from "./StateMark.svelte";
  import WayOut from "./WayOut.svelte";
  import type { Left } from "../lib/aftermath";
  import type { Coded } from "../lib/qr";
  import { sentenceOf, type Told } from "../lib/refused";
  import { toneFor, type State } from "../lib/state";

  interface Props {
    /** How much the finding behind this row can be trusted. */
    state: State;
    /** The state in this row's own words, above the title. */
    eyebrow: string;
    /** What happened, as a sentence an operator can act on. */
    title: string;
    /** The rest of it: what it means, or the refusal with its way out. */
    prose: Told;
    /**
     * What it came to, one fact a line, the name the list is read out under,
     * and what it leaves behind it. Omitted where there is nothing more to say.
     */
    lines?:
      | {
          readonly named: string;
          readonly said: readonly string[];
          readonly left?: readonly Left[] | undefined;
        }
      | undefined;
    /**
     * What it came to that is handed to somebody, each drawn as a code under
     * the lines that carry its text. Omitted where there is nothing to hand.
     */
    codes?: readonly Coded[] | undefined;
    /** What else it says, drawn under the lines. Omitted where there is none. */
    more?: Snippet | undefined;
    /** Buttons. Omitted where there is nothing to press. */
    actions?: Snippet | undefined;
  }

  let { state, eyebrow, title, prose, lines, codes, more, actions }: Props =
    $props();

  const tone = $derived(toneFor(state));
</script>

<!--
  A row that wants the operator. The port carries the severity, the eyebrow
  carries the state in this row's own words, and the prose carries the rest.
  Where there is more to say, one fact a line, it is a list under the prose.
  What a line hands to somebody, such as an address, is drawn as a code under
  it.

  The port's icon is decorative here: the eyebrow beside it already says what
  it means, and announcing both would say it twice.

  The heading is an h3 — a row sits inside a panel, whose title is the h2.
-->
<article class={["item", { watch: tone === "watch", alarm: tone === "alarm" }]}>
  <Port {tone} />
  <div>
    <p class="eyebrow">
      <StateMark {state} />
      <span class="word">{eyebrow}</span>
    </p>
    <h3>{title}</h3>
    <p class="prose"><Said text={sentenceOf(prose)} /></p>
    <WayOut told={prose} />
    {#if lines !== undefined}
      <ul class="lines" aria-label={lines.named}>
        {#each lines.said as line, at (at)}
          <li><Said text={line} /></li>
        {/each}
      </ul>
      {#if lines.left !== undefined}
        <Behind left={lines.left} />
      {/if}
    {/if}
    {#if codes !== undefined && codes.length > 0}
      <ul class="codes">
        {#each codes as code, at (at)}
          <li><Code text={code.text} label={code.label} /></li>
        {/each}
      </ul>
    {/if}
    {#if more !== undefined}
      {@render more()}
    {/if}
  </div>
  {#if actions !== undefined}
    <div class="acts">{@render actions()}</div>
  {/if}
</article>

<style>
  .item {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--sp-4);
    align-items: start;
    padding: var(--sp-4) var(--panel-pad);
    background: var(--paper);
    border-bottom: 1px solid var(--line);
  }

  .item:last-child {
    border-bottom: 0;
  }

  .alarm {
    background: var(--alarm-tint);
  }

  .eyebrow {
    display: flex;
    align-items: center;
    gap: var(--sp-tight);
    margin: 0 0 0.3125rem;
    font-size: var(--text-eyebrow);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: var(--tracking-eyebrow);
    color: var(--faint);
  }

  .watch .eyebrow {
    color: var(--fiber-deep);
  }

  .alarm .eyebrow {
    color: var(--alarm);
  }

  .word {
    /* Its own element so the interpolation is this node's only content. */
    display: contents;
  }

  h3 {
    margin: 0 0 var(--sp-1);
    font-size: var(--text-item);
    font-weight: 600;
  }

  .prose {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  .lines {
    display: grid;
    gap: var(--sp-1);
    margin: var(--sp-2) 0 0;
    padding: 0 0 0 var(--sp-4);
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
    overflow-wrap: anywhere;
  }

  /* A line lemonfiber wrote across several, such as the lines of a file it
     replaced, keeps its breaks. */
  .lines li {
    white-space: pre-line;
  }

  .codes {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-3);
    margin: var(--sp-3) 0 0;
    padding: 0;
    list-style: none;
  }

  /* Stacked, so the prose keeps its measure rather than being squeezed by a
     row of buttons beside it. */
  .acts {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--sp-2);
    min-width: 10.5rem;
  }

  /* Wide enough that the prose loses nothing by sitting them side by side. */
  @media (min-width: 1500px) {
    .acts {
      flex-direction: row;
      align-items: center;
      min-width: 0;
    }
  }

  /* Narrow enough that a column beside the prose leaves it unreadable, so the
     buttons drop below it instead. */
  @media (max-width: 760px) {
    .item {
      grid-template-columns: auto minmax(0, 1fr);
    }

    .acts {
      grid-column: 2;
      flex-direction: row;
      flex-wrap: wrap;
      min-width: 0;
      margin-top: var(--sp-3);
    }
  }
</style>
