<script lang="ts">
  import { linesHere } from "./lines";
  import { wholeHere } from "./whole";
  import { isCopyable } from "../lib/copyable";
  import { explainedBy, type Told } from "../lib/refused";
  import { piecesOf } from "../lib/terms";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** What went wrong, whose sentence is drawn above this. */
    told: Told | undefined;
  }

  let { told }: Props = $props();

  const explained = $derived(explainedBy(told));
  const Line = linesHere();
  const wholeOf = wholeHere();

  /** What the refusal holds beside that, on the operator's screens alone. */
  const beside = $derived(
    explained?.problem === undefined ? [] : wholeOf(explained.problem),
  );
</script>

<!--
  What lemonfiber explained beside the sentence it refused with, or raised an
  alert with: what it means, what it names, and every way out in the order it
  gave them. The first is what to do; each one after it is another way.

  Where to look, or the command to run, is drawn word for word on a line of its
  own. A command lemonfiber itself wrote is offered to be copied: one press
  selects the whole of it, without a script, which a console served without
  encryption could not use. Any other line, and every line a plugin may have
  written, is drawn as text. Where nothing was explained, nothing is drawn.

  Under the ways out is what else the refusal holds: what caused it, how long to
  wait, what each step of a run came to, and how much it matters. Only the
  operator's screens give the words for it, so a member's draw none of it.

  All of it is text lemonfiber sent, and is drawn as text.
-->
{#snippet line(text: string)}
  {#if Line === undefined}
    {#each piecesOf(text, undefined) as piece, at (at)}{#if piece.code === true}<code
          class="lit"
        >
          {piece.text}
        </code>{:else}{piece.text}{/if}{/each}
  {:else}
    <Line {text} />
  {/if}
{/snippet}
{#if explained !== undefined}
  {#if explained.meaning !== undefined}
    <p class="meaning">{@render line(explained.meaning)}</p>
  {/if}
  {#if explained.detail !== undefined}
    <p class="names">{explained.detail}</p>
  {/if}
  {#if explained.remedies.length > 0}
    <ol class="ways" aria-label={m.way_out()}>
      {#each explained.remedies as remedy, at (at)}
        <li>
          <span class="lead">
            {at === 0 ? m.way_out_first() : m.way_out_or()}
          </span>
          <span class="act">{@render line(remedy.action)}</span>
          {#if remedy.detail !== undefined && remedy.detail !== null}
            {#if explained.own === true && isCopyable(remedy.detail)}
              <code class="copy">{remedy.detail}</code>
            {:else}
              <span class="place">{remedy.detail}</span>
            {/if}
          {/if}
        </li>
      {/each}
    </ol>
  {/if}
  {#if beside.length > 0}
    <ul class="beside" aria-label={m.way_out_beside()}>
      {#each beside as one, at (at)}
        <li>{@render line(one)}</li>
      {/each}
    </ul>
  {/if}
{/if}

<style>
  .meaning,
  .names {
    margin: var(--sp-1) 0 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
    overflow-wrap: anywhere;
  }

  .names {
    font-family: var(--mono);
    font-size: var(--text-note);
    white-space: pre-wrap;
  }

  .beside {
    display: grid;
    gap: var(--sp-1);
    margin: var(--sp-2) 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-note);
    color: var(--muted);
    max-width: 76ch;
    overflow-wrap: anywhere;
  }

  .ways {
    display: grid;
    gap: var(--sp-2);
    margin: var(--sp-2) 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-prose);
    color: var(--ink);
    max-width: 76ch;
  }

  .lead {
    font-weight: 600;
  }

  .place,
  .copy {
    display: block;
    width: fit-content;
    max-width: 100%;
    margin: var(--sp-1) 0 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .copy {
    padding: var(--sp-1) var(--sp-2);
    font-family: var(--mono);
    font-size: var(--text-note);
    user-select: all;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: var(--r-sm);
  }

  .lit {
    font-family: var(--mono);
    font-size: 0.92em;
    overflow-wrap: anywhere;
  }
</style>
