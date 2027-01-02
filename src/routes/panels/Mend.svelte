<script lang="ts">
  import Loss from "./Loss.svelte";
  import { lossBefore } from "../../lib/losing";
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import Panel from "../../components/Panel.svelte";
  import Switch from "../../components/Switch.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import type { Freshness } from "../../lib/freshness";
  import {
    acceptable,
    questionOfMend,
    standingOffer,
    standingReset,
    standingUndo,
    type Mend,
    type Mender,
  } from "../../lib/mending";
  import type { Diagnosis } from "../../lib/wire";
  import { readingOf, titleOfDoing } from "../../lib/work";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** What the checks screen can ask for, and what has come of asking. */
    mender: Mender;
    /** The run the warnings to accept are read from. */
    diagnosis: Reading<Diagnosis> | undefined;
    /** When this panel's source last answered. */
    freshness: Freshness;
  }

  let { mender, diagnosis, freshness }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();

  const offerId = $props.id();
  const resetId = `${offerId}-reset`;
  const undoId = `${offerId}-undo`;

  /** The region a row sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /** Put the reader where the row they were standing in was. */
  function landing(): void {
    asked.focus();
  }

  const standing = $derived(standingOffer(mender.work));
  const resetting = $derived(standingReset(mender.work));
  const undoing = $derived(standingUndo(mender.work));
  const question = $derived(
    mender.asked === undefined ? undefined : questionOfMend(mender.asked),
  );
  const silent = $derived(mender.busy || question !== undefined);
  /** Each check that warns, with every warning it gives: one yes accepts them all. */
  const warned = $derived(
    diagnosis?.ok === true ? acceptable(diagnosis.value.findings) : [],
  );
  const parted = $derived(
    question !== undefined ||
      standing !== undefined ||
      resetting !== undefined ||
      mender.work.length > 0,
  );

  /** Ask for something, from a control that stays where it is. */
  function ask(asking: Mend): void {
    mender.onask(asking);
  }
</script>

<!--
  What can be done about what the checks found, and everything that has come of
  asking.

  Seeing what can be put right changes nothing, so it is asked for at once and
  what comes back is the offer: what each repair would do, what else it
  changes, and whether it can be put back. Choosing from it is a list of
  switches, each named after the check it answers, and the yes names the offer
  it was read in, so lemonfiber can refuse to spend it on one that has moved on.

  A full reset is read first too: asked bare it reverts nothing and answers
  with every edit and connection it would revert, listed under its record, and
  the yes carries the name that reading gave itself.

  The rest change something with nothing to read first, so each is asked about
  here before it is sent. A warning is accepted one at a time, and its control
  says which, because a reader listing the controls on a screen is given the
  names and nothing around them.

  Every control that takes its own row away hands focus to the region the row
  was in, rather than letting it fall to the document.
-->
<Panel
  title={m.panel_mending()}
  {freshness}
  reads="checks"
  answer={diagnosis}
  flush
>
  <div class="scope">
    <p><Said text={m.mending_prose()} /></p>
  </div>

  <div class="controls" role="group" aria-label={m.mending_controls()}>
    <Action
      acts="repair"
      label={m.action_offer_repairs()}
      off={silent}
      onclick={() => {
        ask({ doing: "repair" });
      }}
    />
    <Action
      acts="diagnose"
      label={m.action_diagnose()}
      off={silent}
      onclick={() => {
        ask({ doing: "diagnose" });
      }}
    />
    <Action
      acts="undo"
      label={m.action_undo_last()}
      off={silent}
      onclick={() => {
        ask({ doing: "undo" });
      }}
    />
    <Action
      acts="reset"
      label={m.action_reset()}
      off={silent}
      onclick={() => {
        ask({ doing: "reset" });
      }}
    />
  </div>

  {#if warned.length > 0}
    <div class="controls" role="group" aria-label={m.mending_warnings()}>
      {#each rowsOf(warned, (one) => one.check) as { key, row: one } (key)}
        <Action
          acts="accept"
          label={m.action_accept({ check: one.title })}
          off={silent}
          onclick={() => {
            ask(one);
          }}
        />
      {/each}
    </div>
  {/if}

  <div
    class={["asked", { parted }]}
    role="status"
    aria-label={m.mending_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#if mender.asked !== undefined && question !== undefined}
      {const asking = $derived(mender.asked)}
      {#snippet answering()}
        <Action
          acts={asking.doing}
          label={question.yes}
          weight="firm"
          onclick={() => {
            mender.onask(asking);
            landing();
          }}
        />
        <Action
          label={m.action_leave_as_is()}
          onclick={() => {
            mender.onleave();
            landing();
          }}
        />
      {/snippet}
      <Item
        state="stopped"
        eyebrow={question.eyebrow}
        title={question.title}
        prose={question.prose}
        lines={asking.doing === "accept"
          ? { named: m.confirm_accept_said(), said: asking.warnings }
          : undefined}
        actions={answering}
      />
    {/if}

    {#if standing !== undefined}
      <section class="offer" aria-labelledby={offerId}>
        <h3 id={offerId}>{m.mending_offer_title()}</h3>
        <p class="prose"><Said text={m.mending_offer_prose()} /></p>
        <ul class="repairs">
          {#each rowsOf(standing.offered, (one) => one.check) as { key, row: one } (key)}
            <li class="repair">
              <div class="words">
                <p class="check">{one.check}</p>
                <p class="prose">{one.does}</p>
                {#if one.effects.length > 0}
                  <p class="prose">
                    {m.mending_effects({ effects: one.effects.join(" ") })}
                  </p>
                {/if}
                <p class="note">
                  {one.reversible
                    ? m.mending_reversible()
                    : m.mending_irreversible()}
                </p>
              </div>
              <Switch
                on={mender.picked.includes(one.check)}
                label={m.mending_choose({ check: one.check })}
                onclick={() => {
                  mender.onpick(one.check);
                }}
              />
            </li>
          {/each}
        </ul>
        <div class="controls">
          <Action
            acts="repair"
            label={m.action_repair_chosen()}
            weight="firm"
            off={mender.busy || mender.picked.length === 0}
            onclick={() => {
              mender.onask({
                doing: "repair",
                offer: standing.agreement,
                agreed: mender.picked,
              });
              landing();
            }}
          />
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              mender.ondrop(standing.id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#if undoing !== undefined}
      {const reading = $derived(undoing)}
      <section class="offer" aria-labelledby={undoId}>
        <h3 id={undoId}>{m.confirm_undo_title()}</h3>
        <p class="prose"><Said text={m.confirm_undo_prose()} /></p>
        {#if reading.offer !== undefined}
          <p class="prose"><Said text={m.undo_deletes_ask()} /></p>
        {/if}
        <div class="controls">
          <Action
            acts="undo"
            label={reading.offer === undefined
              ? m.action_undo_yes()
              : m.action_undo_delete_yes()}
            weight="firm"
            off={mender.busy}
            onclick={() => {
              mender.onask({ doing: "undo", offer: reading.offer });
              mender.ondrop(reading.id);
              landing();
            }}
          />
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              mender.ondrop(reading.id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#if resetting !== undefined}
      {const reading = $derived(resetting)}
      <section class="offer" aria-labelledby={resetId}>
        <h3 id={resetId}>{m.mending_reset_title()}</h3>
        <p class="prose">
          <Said text={m.mending_reset_prose({ offer: reading.offer })} />
        </p>
        <Loss text={lossBefore(mender.work, reading.id)} />
        <div class="controls">
          <Action
            acts="reset"
            label={m.action_reset_yes({ offer: reading.offer })}
            weight="firm"
            off={mender.busy}
            onclick={() => {
              mender.onask({ doing: "reset", offer: reading.offer });
              landing();
            }}
          />
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              mender.ondrop(reading.id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#each rowsOf(mender.work, (one) => one.id) as { key, row: one } (key)}
      {const read = $derived(readingOf(one))}
      {#snippet dropping()}
        <Action
          label={m.action_hide_record()}
          onclick={() => {
            mender.ondrop(one.id);
            landing();
          }}
        />
      {/snippet}
      <Item
        state={read.state}
        eyebrow={read.eyebrow}
        title={titleOfDoing(one.doing, one.scoped)}
        prose={read.prose}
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

  .offer {
    padding: var(--sp-4) 0 0;
    border-bottom: 1px solid var(--line);
  }

  .offer h3,
  .offer > .prose {
    padding: 0 var(--panel-pad);
  }

  h3 {
    margin: 0 0 var(--sp-1);
    font-size: var(--text-item);
    font-weight: 600;
  }

  .repairs {
    display: grid;
    margin: var(--sp-3) 0 0;
    padding: 0;
    list-style: none;
  }

  .repair {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--sp-4);
    align-items: center;
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
  }

  .words {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .check {
    margin: 0 0 var(--sp-1);
    font-family: var(--mono);
    font-size: var(--text-note);
    font-weight: 600;
  }

  .note {
    margin: var(--sp-1) 0 0;
    font-size: var(--text-note);
    color: var(--faint);
  }
</style>
