<script lang="ts">
  import Skeleton from "./Skeleton.svelte";
  import type { Explaining } from "../lib/wire";
  import { deeperOf } from "../lib/glossary";
  import type { Word } from "../lib/wire";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** The word as it reads in the sentence around it. */
    term: string;
    /**
     * The word as the one table files it, which is what is asked about.
     *
     * Not a message. It is what the binary's table is keyed by, and a translated
     * key finds nothing.
     */
    word: string;
    /** How this surface asks what a word means. */
    explain: Explaining;
    /** Whether this reader has opened it before. */
    read?: boolean | undefined;
  }

  let { term, word, explain, read = false }: Props = $props();

  const popId = $props.id();
  const waiting = m.waiting_answer();
  const unanswered = m.word_unanswered();
  const noEntry = m.word_no_entry();

  let open = $state(false);
  let deeper = $state(false);
  let asking = $state(false);
  let said = $state<Word | undefined>(undefined);
  let none = $state(false);

  /**
   * Ask what the word means, and keep what came back.
   */
  async function ask(): Promise<void> {
    asking = true;
    const answer = await explain(word);
    asking = false;
    if (answer.ok) said = answer.value;
    else none = answer.problem.kind === "missing";
  }

  /**
   * Open or close the explanation, asking for it the first time it is wanted.
   */
  function press(): void {
    open = !open;
    if (open && said === undefined) void ask();
  }
</script>

<!--
  A word the interface uses that a reader may not know. The underline says
  there is more to it, and pressing it says what.

  What it says is the binary's answer rather than this surface's own words: the
  vocabulary is one table, served, and a copy of an entry here would be a second
  explanation of a word to keep in step with the first.

  A button rather than a span that answers to hover: an explanation reachable
  only by pointer is one a keyboard reader never gets. Escape closes it and
  leaves focus on the word it came from, so there is nothing to escape twice.

  Nothing is asked until a reader asks. The answer takes the place a bar holds
  until it arrives, and an answer that never arrives is said plainly — a word
  that opens onto nothing is worse than one that was never underlined.

  A word the table has no entry for is said as that, and not as an answer still
  to come. One of them is worth pressing again and the other never will be, and a
  reader told the same sentence for both has no way to know which they met.

  The short answer comes first. Where the table says more, that waits behind
  its own button, so the longer explanation is there for a reader who wants it
  and in the way of nobody who does not.

  A term already read keeps a dotted underline in the line colour. It still
  explains itself; it just stops asking to be pressed.
-->
<span class="wrap">
  <button
    type="button"
    class={["term", { read }]}
    aria-expanded={open}
    aria-describedby={open ? popId : undefined}
    onclick={press}
    onkeydown={(event) => {
      if (event.key === "Escape") open = false;
    }}
  >
    {term}
  </button>{#if open}
    <span class="pop" id={popId} role="note">
      {#if said !== undefined}
        <span class="pop-name">{said.word}</span>
        <span class="pop-meaning">{said.short}</span>
        {const deep = $derived(deeperOf(said))}
        {#if deep !== undefined}
          {#if deeper}
            <span class="pop-meaning">{deep}</span>
          {:else}
            <button
              type="button"
              class="more"
              onclick={() => {
                deeper = true;
              }}
            >
              {m.word_more()}
            </button>
          {/if}
        {/if}
      {:else if asking}
        <Skeleton width="14rem" label={waiting} />
      {:else if none}
        <span class="pop-meaning">{noEntry}</span>
      {:else}
        <span class="pop-meaning">{unanswered}</span>
      {/if}
    </span>
  {/if}
</span>

<style>
  .wrap {
    position: relative;
    display: inline;
  }

  .term {
    padding: 0 0 0.0625rem;
    border-bottom: 1.5px solid var(--fiber);
    font: inherit;
    color: inherit;
    background: none;
    cursor: help;
  }

  .term:hover {
    background: var(--warn-tint);
  }

  .read {
    border-bottom-style: dotted;
    border-bottom-color: var(--line);
  }

  .pop {
    position: absolute;
    z-index: 60;
    top: calc(100% + var(--sp-1));
    left: 0;
    display: flex;
    flex-direction: column;
    gap: var(--sp-2);
    max-width: 20rem;
    padding: var(--sp-4);
    border: 1px solid var(--ink);
    border-radius: var(--r-md);
    background: var(--paper);
    box-shadow: 0 2px 5px var(--shadow);
    font-size: var(--text-prose);
    text-align: left;
    white-space: normal;
  }

  .pop-name {
    font-size: var(--text-item);
    font-weight: 600;
  }

  .pop-meaning {
    color: var(--muted);
  }

  .more {
    align-self: start;
    padding: 0;
    border: none;
    border-bottom: 1px solid currentColor;
    font: inherit;
    color: var(--ink);
    background: none;
    cursor: pointer;
  }
</style>
