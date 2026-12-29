<script lang="ts">
  import { isCopyable, type Runs } from "../lib/copyable";

  interface Props {
    /** What running it does, which the command is announced by. */
    label: string;
    /** The command, word for word. */
    text: string;
    /** What it has to run to be offered as a copy: lemonfiber, where left out. */
    runs?: Runs | undefined;
    /** What there is to know before running it, a line each. */
    notes?: readonly string[];
  }

  let { label, text, runs, notes = [] }: Props = $props();

  const labelId = $props.id();
</script>

<!--
  A command the operator copies and runs as it stands. One press selects the
  whole of it, so it is copied whole without a script, which a console served
  without encryption could not use. A line that may not be offered so is drawn
  as text, under the same words.
-->
{#if isCopyable(text, runs)}
  <figure class="command" aria-labelledby={labelId}>
    <figcaption id={labelId}>{label}</figcaption>
    <pre><code>{text}</code></pre>
    {@render beside()}
  </figure>
{:else}
  <div class="command">
    <p class="label">{label}</p>
    <p class="text">{text}</p>
    {@render beside()}
  </div>
{/if}

{#snippet beside()}
  {#each notes as note, at (at)}
    <p class="note">{note}</p>
  {/each}
{/snippet}

<style>
  .command {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
  }

  figcaption,
  .label {
    margin: 0;
    font-size: var(--text-note);
    font-weight: 600;
    color: var(--muted);
  }

  .text {
    margin: 0;
    font-size: var(--text-prose);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .note {
    margin: 0;
    font-size: var(--text-note);
    color: var(--muted);
  }

  pre {
    margin: 0;
    padding: var(--sp-2) var(--sp-3);
    font-family: var(--mono);
    font-size: var(--text-note);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    user-select: all;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: var(--r-sm);
  }
</style>
