<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import Panel from "../../components/Panel.svelte";
  import Said from "../../components/Said.svelte";
  import Skeleton from "../../components/Skeleton.svelte";
  import Value from "../../components/Value.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import { proofLines } from "../../lib/automations";
  import type { Freshness } from "../../lib/freshness";
  import {
    fetchableAlone,
    finderLine,
    itemName,
    lacksLine,
    languagesLine,
    providerLines,
    type Subtitles,
  } from "../../lib/subtitled";
  import type { Subtitler } from "../../lib/subtitling";
  import { readingOf, titleOfDoing } from "../../lib/work";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { refusedBy } from "../../lib/refused";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** Where finding subtitles stands, or why it could not be read. */
    subtitles: Reading<Subtitles> | undefined;
    /** When this panel's source last answered. */
    freshness: Freshness;
    /**
     * What fetching subtitles and proving their wiring asks for. Left out
     * where nothing answers it, which draws where finding them stands alone.
     */
    subtitler?: Subtitler | undefined;
  }

  let { subtitles, freshness, subtitler }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();

  /** The region a record sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /** Put the reader where the record they were standing in was. */
  function landing(): void {
    asked.focus();
  }

  const read = $derived(subtitles?.ok === true ? subtitles.value : undefined);
  const problem = $derived(
    subtitles?.ok === false ? refusedBy(subtitles.problem) : undefined,
  );
  const work = $derived(subtitler?.work ?? []);
  const silent = $derived(subtitler?.busy === true);
</script>

<!--
  Where finding subtitles stands, and what can be asked of it.

  The finder's state comes first, then the languages it looks for in the
  order they are wanted, and whether its wiring is proved, with why not and
  what the proof ran against. Each provider the finder offers says where it
  stands, whether it is used, and whether it needs an account or a paid tier.
  Each title still missing a wanted language names the languages it lacks.

  Fetching now asks for every title missing a language, or for one whole
  title; an episode is fetched with the rest of its series. Proving the wiring
  makes a test fetch. Neither is rehearsed first: neither changes what the
  household chose, and what each came to is a record under the controls.
-->
<Panel
  title={m.panel_subtitles()}
  {freshness}
  reads="subtitles"
  answer={subtitles}
  flush
>
  <div class="scope">
    <p><Said text={m.subtitles_prose()} /></p>
  </div>

  {#if read !== undefined}
    <ul class="facts" aria-label={m.subtitles_standing()}>
      <li><Said text={finderLine(read.state)} /></li>
      {#if read.finder !== undefined && read.finder !== null}
        <li><Said text={m.subtitles_finder({ finder: read.finder })} /></li>
      {/if}
      <li><Said text={languagesLine(read.languages)} /></li>
      {#each proofLines(read.proof) as line, at (at)}
        <li><Said text={line} /></li>
      {/each}
    </ul>

    <h3 class="part">{m.subtitles_providers()}</h3>
    {#if read.providers.length === 0}
      <p class="part prose"><Said text={m.subtitles_no_providers()} /></p>
    {:else}
      <ul class="rows" aria-label={m.subtitles_providers()}>
        {#each rowsOf(read.providers, (provider) => provider.name) as { key, row: provider } (key)}
          <li class="row">
            <p class="named">{provider.name}</p>
            {#each providerLines(provider) as line, at (at)}
              <p class="note"><Said text={line} /></p>
            {/each}
          </li>
        {/each}
      </ul>
    {/if}

    <h3 class="part">{m.subtitles_missing()}</h3>
    {#if read.missing.length === 0}
      <p class="part prose"><Said text={m.subtitles_none_missing()} /></p>
    {:else}
      <ul class="rows" aria-label={m.subtitles_missing()}>
        {#each read.missing as missing, at (at)}
          {const name = $derived(itemName(missing.item))}
          <li class="row">
            <p class="named">{name}</p>
            <p class="note"><Said text={lacksLine(missing)} /></p>
            {#if subtitler !== undefined && fetchableAlone(missing.item)}
              <div class="acts">
                <Action
                  acts="subtitles-fetch"
                  label={m.action_subtitles_fetch_one({ name })}
                  off={silent}
                  onclick={() => {
                    subtitler.onask({
                      doing: "subtitles-fetch",
                      item: { which: missing.item.which, id: missing.item.id },
                    });
                    landing();
                  }}
                />
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  {:else}
    <div class="part">
      {#if problem !== undefined}
        <Value state="unknown" absent={problem} />
      {:else}
        <Skeleton width="18rem" label={m.waiting_answer()} />
      {/if}
    </div>
  {/if}

  {#if subtitler !== undefined}
    <div class="controls" role="group" aria-label={m.subtitles_controls()}>
      <Action
        acts="subtitles-fetch"
        label={m.action_subtitles_fetch()}
        off={silent}
        onclick={() => {
          subtitler.onask({ doing: "subtitles-fetch" });
          landing();
        }}
      />
      <Action
        acts="subtitles-prove"
        label={m.action_subtitles_prove()}
        off={silent}
        onclick={() => {
          subtitler.onask({ doing: "subtitles-prove" });
          landing();
        }}
      />
    </div>
  {/if}

  <div
    class={["asked", { parted: work.length > 0 }]}
    role="status"
    aria-label={m.subtitles_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#if subtitler !== undefined}
      {#each rowsOf(work, (one) => one.id) as { key, row: one } (key)}
        {const said = $derived(readingOf(one))}
        {#snippet dropping()}
          <Action
            label={m.action_hide_record()}
            onclick={() => {
              subtitler.ondrop(one.id);
              landing();
            }}
          />
        {/snippet}
        <Item
          state={said.state}
          eyebrow={said.eyebrow}
          title={titleOfDoing(one.doing, one.scoped)}
          prose={said.prose}
          lines={besideOf(one, telling)}
          actions={dropping}
        />
      {/each}
    {/if}
  </div>
</Panel>

<style>
  .scope {
    padding: var(--sp-4) var(--panel-pad) 0;
  }

  .scope p,
  .prose {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  .facts {
    margin: var(--sp-3) 0 0;
    padding: 0 var(--panel-pad) 0 calc(var(--panel-pad) + var(--sp-4));
    font-size: var(--text-prose);
    overflow-wrap: anywhere;
  }

  .part {
    padding: 0 var(--panel-pad);
  }

  h3 {
    margin: var(--sp-4) 0 var(--sp-1);
    font-size: var(--text-item);
    font-weight: 600;
  }

  .rows {
    display: grid;
    margin: var(--sp-2) 0 0;
    padding: 0;
    list-style: none;
  }

  .row {
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
    overflow-wrap: anywhere;
  }

  .named {
    margin: 0 0 var(--sp-1);
    font-size: var(--text-item);
    font-weight: 600;
  }

  .note {
    margin: var(--sp-1) 0 0;
    font-size: var(--text-note);
    color: var(--faint);
  }

  .acts {
    margin: var(--sp-2) 0 0;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
    padding: var(--sp-3) var(--panel-pad);
  }

  .parted {
    border-top: 1px solid var(--line);
  }

  .asked:focus {
    outline: none;
  }
</style>
