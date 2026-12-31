<script lang="ts">
  import Loss from "./Loss.svelte";
  import { lossBefore } from "../../lib/losing";
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import Panel from "../../components/Panel.svelte";
  import Unfinished from "./Unfinished.svelte";
  import OfflineParts from "./OfflineParts.svelte";
  import { everyGiven, flipped } from "../../lib/offline";
  import { interruptedBy, wholeStack } from "../../lib/inflight";
  import type { Freshness } from "../../lib/freshness";
  import { stepLine } from "../../lib/updated";
  import {
    movesApart,
    standingPlan,
    titleOfPlan,
    titleOfUpdate,
    yesTo,
    type Updater,
  } from "../../lib/updating";
  import { readingOf } from "../../lib/work";
  import Marked from "./Marked.svelte";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** What moving onto this build's pins asks for, and what came of it. */
    updater: Updater;
    /** When this panel's source last answered. */
    freshness: Freshness;
  }

  let { updater, freshness }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();

  const planId = $props.id();

  /** The region a row sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /** Put the reader where the row they were standing in was. */
  function landing(): void {
    asked.focus();
  }

  const plan = $derived(standingPlan(updater.work));

  /** Every approval given so far under each plan, by the record it came on. */
  let approvedBy = $state<Readonly<Record<string, readonly string[]>>>({});
  const parted = $derived(updater.work.length > 0);
</script>

<!--
  Moving the stack onto the versions this build pins.

  What updating would change is read first: unconfirmed, it moves nothing and
  answers with every step, how large each is, whether anything walks it back
  and what it means. The yes under that is the same request, confirmed, and
  carries back the offer the steps were read under, so lemonfiber takes those
  steps or refuses where they have moved since. What is still downloading is
  named above the yes, with letting it finish first beside it.

  A plan that moves a part into a plugin of this build names each move, every
  privileged shape it would take with a switch of its own that approves it,
  and how many are given; the yes carries every approval given and waits until
  every one is.

  Beside each step of the whole stack's plan, moving that service alone is
  offered. It is read first the same way. What an update stops, and why, is what
  lemonfiber says of it, above its steps; what is downloading is named for all of
  the stack.
-->
<Panel title={m.panel_updates()} {freshness} flush>
  <div class="scope">
    <p><Said text={m.updates_prose()} /></p>
  </div>

  <div class="controls">
    <Action
      acts="update"
      label={m.action_update_plan()}
      off={updater.busy}
      onclick={() => {
        updater.onask({ doing: "update" });
        landing();
      }}
    />
  </div>

  <div
    class={["asked", { parted }]}
    role="status"
    aria-label={m.updates_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#if plan !== undefined}
      {const told = $derived(interruptedBy(updater.inflight(wholeStack), true))}
      {const approved = $derived(approvedBy[plan.id] ?? [])}
      {const given = $derived(everyGiven(plan.parts, approved))}
      <section class="plan" aria-labelledby={planId}>
        <h3 id={planId}>{titleOfPlan(plan)}</h3>
        <p class="prose"><Said text={m.update_plan_prose()} /></p>
        {#if plan.stops.length > 0}
          <h4>{m.update_stops_heading()}</h4>
          <ul class="steps">
            {#each plan.stops as line, at (at)}
              <li><Said text={line} /></li>
            {/each}
          </ul>
        {/if}
        {#if plan.steps.length > 0}
          <ul class="steps">
            {#each rowsOf(plan.steps, (step) => step.service) as { key, row: step } (key)}
              <li>
                <Said text={stepLine(step)} />
                <Marked service={step.service} name={step.service} />
                {#if movesApart(plan)}
                  <Action
                    acts="update"
                    label={m.action_update_one({ service: step.service })}
                    off={updater.busy}
                    onclick={() => {
                      updater.onask({ doing: "update", service: step.service });
                      landing();
                    }}
                  />
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
        {#if plan.parts.length > 0}
          <OfflineParts
            parts={plan.parts}
            {approved}
            onflip={(approval: string) => {
              approvedBy = {
                ...approvedBy,
                [plan.id]: flipped(approved, approval),
              };
            }}
          />
        {/if}
        <Loss text={lossBefore(updater.work, plan.id)} />
        <Unfinished {told} />
        <div class="acts">
          {#if told.finishing}
            <Action
              acts="update"
              label={m.inflight_finish()}
              weight="firm"
              off={updater.busy || !given}
              onclick={() => {
                updater.onask(yesTo(plan, "finish", approved));
                landing();
              }}
            />
          {/if}
          {#if told.ready}
            <Action
              acts="update"
              label={m.action_update_yes()}
              weight="firm"
              off={updater.busy || !given}
              onclick={() => {
                updater.onask(
                  yesTo(
                    plan,
                    told.finishing ? "interrupt" : "unsaid",
                    approved,
                  ),
                );
                landing();
              }}
            />
          {/if}
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              updater.ondrop(plan.id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#each rowsOf(updater.work, (one) => one.id) as { key, row: one } (key)}
      {const said = $derived(readingOf(one))}
      {#snippet dropping()}
        <Action
          label={m.action_hide_record()}
          onclick={() => {
            updater.ondrop(one.id);
            landing();
          }}
        />
      {/snippet}
      <Item
        state={said.state}
        eyebrow={said.eyebrow}
        title={titleOfUpdate(one)}
        prose={said.prose}
        lines={besideOf(one, telling)}
        actions={dropping}
      />
    {/each}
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

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
    padding: var(--sp-3) var(--panel-pad);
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

  .plan {
    display: grid;
    gap: var(--sp-3);
    padding: var(--sp-4) var(--panel-pad);
    border-bottom: 1px solid var(--line);
    overflow-wrap: anywhere;
  }

  h3,
  h4 {
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
  }

  .steps {
    display: grid;
    gap: var(--sp-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-2);
    font-size: var(--text-prose);
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }
</style>
