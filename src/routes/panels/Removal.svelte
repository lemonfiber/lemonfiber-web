<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import Panel from "../../components/Panel.svelte";
  import WayOut from "../../components/WayOut.svelte";
  import Segmented from "../../components/Segmented.svelte";
  import Unfinished from "./Unfinished.svelte";
  import { bytes } from "../../lib/figures";
  import { interruptedBy, wholeStack } from "../../lib/inflight";
  import type { Freshness } from "../../lib/freshness";
  import { everyTier, labelOfTier, type Tier } from "../../lib/removed";
  import {
    standingForget,
    standingRemoval,
    standingUnseen,
    tierChosen,
    type Remover,
  } from "../../lib/removing";
  import { readingOf, titleOfDoing } from "../../lib/work";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** What forgetting and removing ask for, and what came of each. */
    remover: Remover;
    /** When this panel's source last answered. */
    freshness: Freshness;
  }

  let { remover, freshness }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();

  const forgetId = $props.id();

  /** The region a row sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /** Which removal is to be listed. */
  let tier = $state<Tier>("stop");

  /** Put the reader where the row they were standing in was. */
  function landing(): void {
    asked.focus();
  }

  const forgetting = $derived(standingForget(remover.work));
  const unseen = $derived(standingUnseen(remover.work));
  const survey = $derived(standingRemoval(remover.work));
  const parted = $derived(remover.work.length > 0);
</script>

<!--
  Forgetting what lemonfiber keeps, and taking it off this machine.

  Each is listed first: unconfirmed, it removes nothing and answers with what
  it would reach. The yes stands under that listing and is the same request,
  confirmed. A removal's listing names itself, and the yes carries that name,
  so lemonfiber removes what was read or refuses. Above the yes to a forget
  stand which services still run and that it makes no backup, and while one
  runs there is no yes. Where Docker does not answer, lemonfiber refuses that yes
  and says what is lost for good; going on all the same is a question of its
  own, whose yes names the listing that was shown. Taking the media says what
  everything going comes to over its yes. What is still downloading is
  named above the yes, with letting it finish first beside it.
-->
<Panel title={m.panel_removal()} {freshness} flush>
  <div class="scope">
    <p><Said text={m.removal_prose()} /></p>
  </div>

  <div class="controls">
    <Action
      acts="forget"
      label={m.action_forget_list()}
      off={remover.busy}
      onclick={() => {
        remover.onask({ doing: "forget" });
        landing();
      }}
    />
    <Segmented
      label={m.removal_tier()}
      options={everyTier.map((one) => ({
        value: one,
        label: labelOfTier(one),
      }))}
      selected={tier}
      onselect={(value: string) => {
        tier = tierChosen(value, tier);
      }}
    />
    <Action
      acts="uninstall"
      label={m.action_remove_list()}
      off={remover.busy}
      onclick={() => {
        remover.onask({ doing: "uninstall", tier });
        landing();
      }}
    />
  </div>

  <div
    class={["asked", { parted }]}
    role="status"
    aria-label={m.removal_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#if forgetting !== undefined}
      <section class="plan" aria-labelledby={`${forgetId}-forget`}>
        <h3 id={`${forgetId}-forget`}>{m.forget_plan_title()}</h3>
        <p class="prose"><Said text={m.forget_plan_prose()} /></p>
        {#each forgetting.warnings as warning, at (at)}
          <p class="prose"><Said text={warning} /></p>
        {/each}
        <div class="acts">
          {#if forgetting.ready}
            <Action
              acts="forget"
              label={m.action_forget_yes()}
              weight="firm"
              off={remover.busy}
              onclick={() => {
                remover.onask({ doing: "forget", confirm: true });
                landing();
              }}
            />
          {/if}
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              remover.ondrop(forgetting.id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#if unseen !== undefined}
      {const { id, refused, agreement } = $derived(unseen)}
      <section class="plan" aria-labelledby={`${forgetId}-unseen`}>
        <h3 id={`${forgetId}-unseen`}>{m.forget_unseen_title()}</h3>
        <p class="prose">{refused.said}</p>
        <WayOut told={refused} />
        <p class="prose">
          <Said text={m.forget_unseen_prose({ agreement })} />
        </p>
        <div class="acts">
          <Action
            acts="forget"
            label={m.action_forget_unseen()}
            weight="firm"
            off={remover.busy}
            onclick={() => {
              remover.onask({ doing: "forget", unseen: agreement });
              landing();
            }}
          />
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              remover.ondrop(id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#if survey !== undefined}
      {const told = $derived(interruptedBy(remover.inflight(wholeStack), true))}
      <section class="plan" aria-labelledby={`${forgetId}-remove`}>
        <h3 id={`${forgetId}-remove`}>
          {m.remove_plan_title({ tier: labelOfTier(survey.tier) })}
        </h3>
        <p class="prose"><Said text={m.remove_plan_prose()} /></p>
        {#if survey.tier === "media"}
          <p class="prose">
            {m.remove_media_prose({ size: bytes(survey.bytes) })}
          </p>
        {/if}
        <Unfinished {told} />
        <div class="acts">
          {#if told.finishing}
            <Action
              acts="uninstall"
              label={m.inflight_finish()}
              weight="firm"
              off={remover.busy}
              onclick={() => {
                remover.onask({
                  doing: "uninstall",
                  tier: survey.tier,
                  offer: survey.offer,
                  wait: true,
                });
                landing();
              }}
            />
          {/if}
          {#if told.ready}
            <Action
              acts="uninstall"
              label={m.action_remove_yes()}
              weight="firm"
              off={remover.busy}
              onclick={() => {
                remover.onask({
                  doing: "uninstall",
                  tier: survey.tier,
                  offer: survey.offer,
                  wait: false,
                });
                landing();
              }}
            />
          {/if}
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              remover.ondrop(survey.id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#each rowsOf(remover.work, (one) => one.id) as { key, row: one } (key)}
      {const said = $derived(readingOf(one))}
      {#snippet dropping()}
        <Action
          label={m.action_hide_record()}
          onclick={() => {
            remover.ondrop(one.id);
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
    align-items: center;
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

  h3 {
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }
</style>
