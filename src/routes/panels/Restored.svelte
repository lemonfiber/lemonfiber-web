<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Panel from "../../components/Panel.svelte";
  import Said from "../../components/Said.svelte";
  import Tag from "../../components/Tag.svelte";
  import type { Freshness } from "../../lib/freshness";
  import {
    choiceLines,
    shutLines,
    standingChoice,
    titleOfChoosing,
    wordOfChoosing,
    yesToChoosing,
    type Choice,
    type Choose,
    type Restored,
  } from "../../lib/restored";
  import { rowsOf } from "../../lib/rows";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** What a restore left to decide about the household. */
    restored: Restored;
    /** What the newest choice came to, or would come to, where one was asked for. */
    came: Choice | undefined;
    /** Whether something asked for is still going. */
    busy: boolean;
    /** Ask what letting somebody in or keeping them out would do, or agree to it. */
    onask: (choose: Choose) => void;
    /** Put the reading of one away. */
    onleave: () => void;
    /** When this panel's source last answered. */
    freshness: Freshness;
  }

  let { restored, came, busy, onask, onleave, freshness }: Props = $props();

  const stuckId = $props.id();
  const backId = `${stuckId}-back`;
  const askedId = `${stuckId}-asked`;

  /** The region an answer sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  const stuck = $derived(restored.stuck ?? []);
  const back = $derived(restored.back ?? []);
  const shut = $derived(shutLines(restored));
  const standing = $derived(standingChoice(came));

  /** Ask for one, and put the reader where it is answered. */
  function ask(choose: Choose): void {
    onask(choose);
    asked.focus();
  }
</script>

<!--
  Who a restore brings back into the household. Whoever had left and could not
  be kept out is named with why, and the media server stays stopped for them;
  whoever comes back switched on is named where nobody could tell lemonfiber who
  left since the backup was made, in the order it gives them.

  Each choice is about one person and is read first: asked bare it changes
  nothing and answers with what would follow, and the yes under that carries the
  offer it gave itself.
-->
<Panel title={m.panel_restored()} {freshness} flush>
  {#if shut.length > 0}
    <ul class="part lines">
      {#each shut as line, at (at)}
        <li><Said text={line} /></li>
      {/each}
    </ul>
  {/if}

  {#if stuck.length > 0}
    <section class="part" aria-labelledby={stuckId}>
      <h3 id={stuckId}>{m.restored_stuck_title()}</h3>
      <p><Said text={m.restored_stuck_prose()} /></p>
      <ul class="people">
        {#each rowsOf(stuck, (one) => one.name) as { key, row: one } (key)}
          {const choose = $derived<Choose>({
            doing: "household-let-in",
            name: one.name,
          })}
          <li>
            <p class="name">{one.name}</p>
            <p><Said text={one.why} /></p>
            {#if one.may_return}
              <Action
                label={wordOfChoosing(choose)}
                off={busy}
                onclick={() => {
                  ask(choose);
                }}
              />
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if back.length > 0}
    <section class="part" aria-labelledby={backId}>
      <h3 id={backId}>{m.restored_back_title()}</h3>
      <p><Said text={m.restored_back_prose()} /></p>
      <ul class="people">
        {#each rowsOf(back, (one) => one.name) as { key, row: one } (key)}
          {const choose = $derived<Choose>({
            doing: "household-keep-out",
            name: one.name,
          })}
          <li>
            <p class="name">{one.name}</p>
            {#if one.administers}
              <Tag label={m.restored_administers()} />
            {/if}
            {#if one.may_keep_out}
              <Action
                label={wordOfChoosing(choose)}
                off={busy}
                onclick={() => {
                  ask(choose);
                }}
              />
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <div
    class={["asked", { part: came !== undefined }]}
    role="status"
    aria-label={m.restored_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#if standing !== undefined}
      {const { said, ...agreed } = $derived(standing)}
      <section aria-labelledby={askedId}>
        <h3 id={askedId}>{titleOfChoosing(agreed)}</h3>
        <p><Said text={said} /></p>
        <div class="acts">
          <Action
            label={yesToChoosing(agreed)}
            weight="firm"
            off={busy}
            onclick={() => {
              ask(agreed);
            }}
          />
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              onleave();
              asked.focus();
            }}
          />
        </div>
      </section>
    {:else if came !== undefined}
      <ul class="lines">
        {#each choiceLines(came) as line, at (at)}
          <li><Said text={line} /></li>
        {/each}
      </ul>
    {/if}
  </div>
</Panel>

<style>
  .part {
    display: grid;
    gap: var(--sp-2);
    padding: var(--sp-4) var(--panel-pad);
    border-top: 1px solid var(--line);
    overflow-wrap: anywhere;
  }

  .part:first-child {
    border-top: 0;
  }

  h3,
  p,
  .lines,
  .people {
    margin: 0;
  }

  h3,
  .name {
    font-size: var(--text-item);
    font-weight: 600;
  }

  p,
  .lines {
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  .name {
    color: var(--text);
  }

  .lines,
  .people {
    display: grid;
    gap: var(--sp-2);
    padding: 0;
    list-style: none;
  }

  .lines.part {
    padding: var(--sp-4) var(--panel-pad);
  }

  .people > li {
    display: grid;
    gap: var(--sp-1);
    justify-items: start;
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
    margin-top: var(--sp-2);
  }

  .asked:focus {
    outline: none;
  }
</style>
