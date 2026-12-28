<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Field from "../../components/Field.svelte";
  import ShowAll from "../../components/ShowAll.svelte";
  import Panel from "../../components/Panel.svelte";
  import Skeleton from "../../components/Skeleton.svelte";
  import Switch from "../../components/Switch.svelte";
  import Value from "../../components/Value.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import type { Freshness } from "../../lib/freshness";
  import { explainedHere } from "../../lib/explained.svelte";
  import { entryLines, type Vocabulary } from "../../lib/glossary";
  import { SHORT_DETAILED, Shortening } from "../../lib/shortening.svelte";
  import * as m from "../../paraglide/messages.js";
  import type { Definer } from "../defining.svelte";
  import { rowsOf } from "../../lib/rows";
  import { refusedBy } from "../../lib/refused";

  interface Props {
    /** Every word lemonfiber explains, or why they could not be read. */
    glossary: Reading<Vocabulary> | undefined;
    /** When this panel's source last answered. */
    freshness: Freshness;
    /** What asking lemonfiber about one word asks for. Left out where nothing answers it. */
    definer?: Definer | undefined;
  }

  let { glossary, freshness, definer }: Props = $props();

  /** The word as typed so far. */
  let typed = $state("");

  const explained = explainedHere();

  const words = $derived(glossary?.ok === true ? glossary.value : undefined);
  const problem = $derived(
    glossary?.ok === false ? refusedBy(glossary.problem) : undefined,
  );

  /** Whether the list is shown whole. */
  const short = new Shortening(SHORT_DETAILED);
</script>

<!--
  Every word lemonfiber explains, in the order somebody meets them: each under
  the word itself, with what it is for and what it costs or gains, more where
  there is more, what other services call it, and the other forms lemonfiber
  writes it in. The explanations are the binary's own, served from the one
  table, and nothing here keeps a copy of them. Where the console explains
  terms where they stand, the switch here turns that off or on again, for this
  browser alone.

  One word can also be asked of lemonfiber as it was met, in whatever case and
  form, and the answer is its entry or lemonfiber's own words for what it
  explains instead.
-->
<Panel
  title={m.panel_words()}
  {freshness}
  reads="explain"
  answer={glossary}
  flush
>
  <div class="scope">
    <p>{m.glossary_prose()}</p>
    {#if explained !== undefined}
      {const shown = $derived(explained)}
      <div class="switching">
        <p>{m.glossary_explain_prose()}</p>
        <Switch
          on={shown.on}
          label={m.glossary_explain()}
          onclick={() => {
            shown.on = !shown.on;
          }}
        />
      </div>
    {/if}
    {#if definer !== undefined}
      {const asking = $derived(definer)}
      <form
        onsubmit={(event: SubmitEvent) => {
          event.preventDefault();
          asking.onlook(typed.trim());
        }}
      >
        <p>{m.glossary_look_prose()}</p>
        <Field
          label={m.glossary_look_word()}
          value={typed}
          oninput={(word: string) => {
            typed = word;
          }}
        />
        <Action
          label={m.glossary_look()}
          off={asking.busy || typed.trim() === ""}
          submits
        />
      </form>
      {#if asking.reading?.ok === true}
        {const entry = $derived(asking.reading.value)}
        <div class="looked" role="status">
          <h3>{entry.word}</h3>
          {#each entryLines(entry) as line, at (at)}
            <p><span class="word">{line}</span></p>
          {/each}
        </div>
      {:else if asking.reading !== undefined}
        <div role="status">
          <Value state="unknown" absent={refusedBy(asking.reading.problem)} />
        </div>
      {/if}
    {/if}
    {#if words === undefined && problem !== undefined}
      <Value state="unknown" absent={problem} />
    {:else if words === undefined}
      <Skeleton width="18rem" label={m.waiting_answer()} />
    {:else if words.words.length === 0}
      <p>{m.glossary_none()}</p>
    {/if}
  </div>

  {#if words !== undefined && words.words.length > 0}
    <ul class="entries" aria-label={m.glossary_said()}>
      {#each rowsOf(short.of(words.words), (entry) => entry.word) as { key, row: entry } (key)}
        <li>
          <h3>{entry.word}</h3>
          <ul class="lines">
            {#each entryLines(entry) as line, at (at)}
              <li><span class="word">{line}</span></li>
            {/each}
          </ul>
        </li>
      {/each}
    </ul>
    <ShowAll items={words.words} shortening={short} />
  {/if}
</Panel>

<style>
  .scope {
    display: grid;
    gap: var(--sp-2);
    padding: var(--sp-4) var(--panel-pad) var(--sp-3);
  }

  p {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  form {
    display: grid;
    gap: var(--sp-2);
    justify-items: start;
  }

  .looked {
    display: grid;
    gap: var(--sp-1);
    overflow-wrap: anywhere;
  }

  .switching {
    display: flex;
    gap: var(--sp-3);
    align-items: center;
    justify-content: space-between;
  }

  .entries {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .entries > li {
    display: grid;
    gap: var(--sp-2);
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
  }

  .lines {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .lines li {
    font-size: var(--text-prose);
    color: var(--muted);
  }

  .word {
    /* Its own element so the interpolation is this node's only content. */
    display: contents;
  }
</style>
