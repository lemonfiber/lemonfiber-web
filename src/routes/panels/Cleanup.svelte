<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import Panel from "../../components/Panel.svelte";
  import Skeleton from "../../components/Skeleton.svelte";
  import Value from "../../components/Value.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import {
    appliedLines,
    candidateLine,
    planLine,
    proofLines,
    titleLine,
    wordOfState,
    type Cleanup,
  } from "../../lib/cleaned";
  import type { Cleaner } from "../../lib/cleaning";
  import { bytes, tally } from "../../lib/figures";
  import type { Freshness } from "../../lib/freshness";
  import { readingOf, titleOfDoing } from "../../lib/work";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { refusedBy } from "../../lib/refused";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** Where cleanup stands, or why it could not be read. */
    cleanup: Reading<Cleanup> | undefined;
    /** What drawing, applying and proving a plan asks for, and what came of it. */
    cleaner: Cleaner;
    /** When this panel's source last answered. */
    freshness: Freshness;
  }

  let { cleanup, cleaner, freshness }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();

  /** The region a row sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /** Put the reader where the row they were standing in was. */
  function landing(): void {
    asked.focus();
  }

  const read = $derived(cleanup?.ok === true ? cleanup.value : undefined);
  const problem = $derived(
    cleanup?.ok === false ? refusedBy(cleanup.problem) : undefined,
  );
  const plan = $derived(read?.plan ?? undefined);
  const applied = $derived(read?.applied ?? undefined);
  const parted = $derived(cleaner.work.length > 0);
</script>

<!--
  Where library cleanup stands, the plan waiting for a yes, and what the last
  apply came to.

  The plan names itself by its id. The yes stands under the plan it names and
  carries that id, so what is removed is what was read, or lemonfiber refuses
  and the plan as it now stands is read again. Nothing is offered for removal
  while cleanup is held, unconfigured, or reading less than it needs.
-->
<Panel
  title={m.panel_cleanup()}
  {freshness}
  reads="cleanup"
  answer={cleanup}
  flush
>
  <div class="scope">
    <p><Said text={m.cleanup_prose()} /></p>
    {#if read === undefined && problem !== undefined}
      <Value state="unknown" absent={problem} />
    {:else if read === undefined}
      <Skeleton width="18rem" label={m.waiting_answer()} />
    {:else}
      <ul class="lines" aria-label={m.cleanup_standing()}>
        <li><Said text={wordOfState(read.state)} /></li>
        {#each proofLines(read.proof) as line, at (at)}
          <li><Said text={line} /></li>
        {/each}
        <li>
          <Said text={m.cleanup_idle_days({ days: tally(read.idle_days) })} />
        </li>
        {#if read.refused !== undefined && read.refused !== null}
          <li><Said text={m.cleanup_refused({ why: read.refused })} /></li>
        {/if}
      </ul>
      {#if read.state !== "unconfigured"}
        <div class="controls">
          <Action
            acts="cleanup-plan"
            label={m.action_cleanup_plan()}
            off={cleaner.busy}
            onclick={() => {
              cleaner.onask({ doing: "cleanup-plan" });
              landing();
            }}
          />
          <Action
            acts="cleanup-prove"
            label={m.action_cleanup_prove()}
            off={cleaner.busy}
            onclick={() => {
              cleaner.onask({ doing: "cleanup-prove" });
              landing();
            }}
          />
        </div>
      {/if}
    {/if}
  </div>

  {#if read?.nothing_matches === true}
    <div class="parts">
      <p><Said text={m.cleanup_nothing_matches()} /></p>
    </div>
  {:else if read !== undefined && plan !== undefined}
    <div class="parts">
      <p><Said text={planLine(plan)} /></p>
      <ul class="lines" aria-label={m.cleanup_planned()}>
        {#each rowsOf(plan.titles, (title) => `${title.curator}/${typeof title.id}/${String(title.id)}`) as { key, row: title } (key)}
          <li>
            <Said text={titleLine(title)} />
            <ul class="lines candidates">
              {#each rowsOf(title.candidates, (candidate) => candidate.file.id) as { key, row: candidate } (key)}
                <li><Said text={candidateLine(candidate)} /></li>
              {/each}
            </ul>
          </li>
        {/each}
      </ul>
      {#if read.state === "awaiting-confirmation"}
        <p><Said text={m.cleanup_offer()} /></p>
        <Action
          acts="cleanup-apply"
          label={m.action_cleanup_apply({ size: bytes(plan.reclaims) })}
          weight="firm"
          off={cleaner.busy}
          onclick={() => {
            cleaner.onask({ doing: "cleanup-apply", plan: plan.id });
            landing();
          }}
        />
      {:else}
        <p><Said text={m.cleanup_not_offered()} /></p>
      {/if}
    </div>
  {/if}

  {#if applied !== undefined}
    <div class="parts">
      <ul class="lines" aria-label={m.cleanup_last_applied()}>
        {#each appliedLines(applied) as line, at (at)}
          <li><Said text={line} /></li>
        {/each}
      </ul>
    </div>
  {/if}

  <div
    class={["asked", { parted }]}
    role="status"
    aria-label={m.cleanup_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#each rowsOf(cleaner.work, (one) => one.id) as { key, row: one } (key)}
      {const said = $derived(readingOf(one))}
      {#snippet dropping()}
        <Action
          label={m.action_hide_record()}
          onclick={() => {
            cleaner.ondrop(one.id);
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
  </div>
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

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }

  .parts {
    display: grid;
    gap: var(--sp-3);
    justify-items: start;
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
    overflow-wrap: anywhere;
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

  .candidates {
    padding-inline-start: var(--sp-4);
    margin-top: var(--sp-1);
  }

  /* The rule appears only when there is something under it, so a panel nobody
     has asked anything of ends at its own border rather than at a spare line. */
  .parted {
    border-top: 1px solid var(--line);
  }

  /* Focus is put here after a row is taken away, and it is not a place the tab
     order stops at, so the ring would mark somewhere nobody steered to. */
  .asked:focus {
    outline: none;
  }
</style>
