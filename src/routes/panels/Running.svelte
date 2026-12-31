<script lang="ts">
  import Loss from "./Loss.svelte";
  import { beyondBefore } from "../../lib/beyond";
  import { lossBefore } from "../../lib/losing";
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import Panel from "../../components/Panel.svelte";
  import type { Freshness } from "../../lib/freshness";
  import Unfinished from "./Unfinished.svelte";
  import OfflineParts from "./OfflineParts.svelte";
  import Beyond from "./Beyond.svelte";
  import StartOffer from "./StartOffer.svelte";
  import { besideOf, tellingHere } from "../telling";
  import {
    everyGiven,
    flipped,
    unansweredStart,
    type Unanswered,
  } from "../../lib/offline";
  import { afterStop, cutOff, stopsOf } from "../../lib/cutoff";
  import { interruptedBy, stoppingForms } from "../../lib/inflight";
  import {
    offeredStop,
    rehearsalTitle,
    stopQuestion,
  } from "../../lib/restarting";
  import {
    askable,
    askingOf,
    everyDoing,
    readingOf,
    takesForms,
    titleOfDoing,
    wordOfDoing,
    type Controls,
    type Work,
  } from "../../lib/work";
  import Wanting from "./Wanting.svelte";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";

  interface Props extends Controls {
    /** When this panel's source last answered. */
    freshness: Freshness;
    /** The records other panels on the same screen draw, with what they say. */
    elsewhere: readonly Work[];
  }

  let {
    chosen,
    work,
    waiting,
    confirming,
    busy,
    onpress,
    onfinish,
    inflight,
    onleave,
    ondrop,
    onhush,
    onrestart,
    onstart,
    freshness,
    elsewhere,
  }: Props = $props();

  const telling = tellingHere();

  /** Every line this screen draws beside the record of the job that said it. */
  const beside = $derived(
    [...work, ...elsewhere].flatMap((one) =>
      one.at === "under-way" ? telling(one.job) : [],
    ),
  );

  /** Every approval given so far under each record that offers parts, by its id. */
  let approvedBy = $state<Readonly<Record<string, readonly string[]>>>({});

  /** Turn one approval under a record on, or off where it is on. */
  function flip(id: string, approval: string): void {
    approvedBy = {
      ...approvedBy,
      [id]: flipped(approvedBy[id] ?? [], approval),
    };
  }

  /** The region a row sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /**
   * Put the reader where the row they were standing in was.
   *
   * Four controls here take their own row off the screen. A button removed
   * under a reader's focus drops that focus to the document, where nothing is
   * announced and the next tab starts at the top of the page. The region the
   * row sat in is named and holds whatever is left of it, so landing there says
   * where they are.
   */
  function landing(): void {
    asked.focus();
  }

  const scoped = $derived(chosen.length > 0);
  const asking = $derived(askingOf(confirming, scoped));
  const silent = $derived(busy || asking !== undefined);
  const parted = $derived(
    asking !== undefined || waiting !== undefined || work.length > 0,
  );
  const byForm = everyDoing.filter((doing) => takesForms.includes(doing));
  const whole = everyDoing.filter((doing) => !takesForms.includes(doing));
</script>

<!--
  What this surface can ask of the stack, and everything that has come of asking.

  Two groups, because two things are being acted on. The first acts on the forms
  chosen above, or on the whole stack where none were; the second takes no forms
  at all, and a selection silently ignored would be the same request answered
  with a different one. A line above them says which of the two the first group
  reaches, so pressing a control is never a guess about what it reaches.

  That line is announced when it changes. Taking a form up in the panel above
  changes what five controls down here will do, and a reader who cannot see the
  line has nothing else that says so.

  Three of the first group can do nothing until something has been chosen and
  are silenced until it has, rather than sending a request lemonfiber would
  refuse for the reason already visible on the screen.

  The controls come first and what they produced comes after, so a reader who
  presses one and moves forward reaches the answer rather than having to go back
  for it. A question about something costly is answered in the same place, which
  is why a control is silenced rather than taken away while one is standing: a
  button removed under a reader's own focus leaves them nowhere.

  What lemonfiber said while a wait was going on is its own row rather than part
  of a record. One wait speaks at a time and does not name the work it belongs
  to, so a line filed under one job would be a claim the stream never made.

  The stamp is the stream's. A record is this tab's own and has no source to be
  fresh against; the wait's line is the one thing here that came from one.

  A restart and a switch are read before they are made: pressing one rehearses
  it, and the row that comes back names every program it would restart or stop,
  with the yes beside them. A restart's yes carries back the offer they were
  read under, so what restarts is what was read, or nothing where that has
  changed.

  A start or a switch that brings in a part this build installs names each
  part, every privileged shape it would take with a switch of its own that
  approves it, and how many are given; its yes waits until every one is. A
  start that offers installs writes and starts nothing until it is answered,
  so its row is the question, and the yes is the same start answering it.

  A stop, a restart and a switch each name the downloads they would interrupt,
  above the yes, and the yes waits until the stack has said. A stop also offers
  letting them finish first.

  What puts a row away names what it puts away. A reader listing the controls on
  a screen is given the names and nothing around them, and four of one name is
  four controls they cannot tell apart.

  Each of those four takes its own row with it, so each hands focus to the region
  the row was in rather than letting it fall to the document. `aria-disabled`
  covers the control that is silenced; this covers the control that is gone.
-->
<Panel title={m.panel_running()} {freshness} flush>
  <div class="scope" role="status">
    <p>{scoped ? m.running_scope_some() : m.running_scope_none()}</p>
  </div>

  <div class="controls" role="group" aria-label={m.running_controls()}>
    {#each rowsOf(byForm, (doing) => doing) as { key, row: doing } (key)}
      <Action
        acts={doing}
        label={wordOfDoing(doing, scoped)}
        off={silent || !askable(doing, chosen)}
        onclick={() => {
          onpress(doing);
        }}
      />
    {/each}
  </div>

  <div class="controls" role="group" aria-label={m.running_whole_controls()}>
    {#each rowsOf(whole, (doing) => doing) as { key, row: doing } (key)}
      <Action
        acts={doing}
        label={wordOfDoing(doing, scoped)}
        off={silent}
        onclick={() => {
          onpress(doing);
        }}
      />
    {/each}
  </div>

  <div
    class={["asked", { parted }]}
    role="status"
    aria-label={m.running_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#if asking !== undefined}
      {const told = $derived(
        interruptedBy(inflight(stoppingForms(chosen)), true),
      )}
      {#snippet stopping()}
        <Unfinished {told} />
      {/snippet}
      {#snippet answering()}
        {#if told.finishing}
          <Action
            label={m.inflight_finish()}
            weight="firm"
            onclick={() => {
              onfinish();
              landing();
            }}
          />
        {/if}
        {#if told.ready}
          <Action
            acts={asking.doing}
            label={asking.question.yes}
            weight="firm"
            onclick={() => {
              onpress(asking.doing);
              landing();
            }}
          />
        {/if}
        <Action
          label={m.action_leave_running()}
          onclick={() => {
            onleave();
            landing();
          }}
        />
      {/snippet}
      <Item
        state="stopped"
        eyebrow={asking.question.eyebrow}
        title={asking.question.title}
        prose={asking.question.prose}
        more={stopping}
        actions={answering}
      />
    {/if}

    {#if waiting !== undefined && !beside.includes(waiting)}
      {#snippet hushing()}
        <Action
          label={m.action_hide_line()}
          onclick={() => {
            onhush();
            landing();
          }}
        />
      {/snippet}
      <Item
        state="part"
        eyebrow={m.eyebrow_under_way()}
        title={m.waiting_still()}
        prose={waiting}
        actions={hushing}
      />
    {/if}

    {#each rowsOf(work, (one) => one.id) as { key, row: one } (key)}
      {const read = $derived(readingOf(one))}
      {const offered = $derived(offeredStop(one))}
      {const unanswered = $derived(unansweredStart(one))}
      {const approved = $derived(approvedBy[one.id] ?? [])}
      {#if unanswered !== undefined}
        <StartOffer
          {unanswered}
          {inflight}
          loss={lossBefore(work, one.id)}
          beyond={beyondBefore(work, one.id)}
          {busy}
          onstart={(answered: Unanswered, given: readonly string[]) => {
            onstart(answered, given);
            landing();
          }}
          onleave={() => {
            ondrop(one.id);
            landing();
          }}
        />
      {:else if offered === undefined}
        {#snippet dropping()}
          <Action
            label={m.action_hide_record()}
            onclick={() => {
              ondrop(one.id);
              landing();
            }}
          />
        {/snippet}
        {#snippet wanting()}
          <Wanting work={one} />
        {/snippet}
        <Item
          state={read.state}
          eyebrow={read.eyebrow}
          title={one.given.dry_run === true
            ? rehearsalTitle(one.doing)
            : titleOfDoing(one.doing, one.scoped)}
          prose={read.prose}
          lines={besideOf(one, telling)}
          more={wanting}
          actions={dropping}
        />
      {:else}
        {const asked = $derived(stopQuestion(offered))}
        {const told = $derived(
          cutOff(inflight, stopsOf(one), afterStop(offered)),
        )}
        {#snippet interrupting()}
          {#if offered.parts.length > 0}
            <OfflineParts
              parts={offered.parts}
              restarts={offered.restarts}
              {approved}
              onflip={(approval: string) => {
                flip(one.id, approval);
              }}
            />
          {/if}
          <Beyond lines={beyondBefore(work, one.id)} />
          <Loss text={lossBefore(work, one.id)} />
          <Unfinished {told} />
        {/snippet}
        {#snippet agreeing()}
          {#if asked.yes !== undefined && told.ready}
            <Action
              label={asked.yes}
              weight="firm"
              off={busy || !everyGiven(offered.parts, approved)}
              onclick={() => {
                onrestart(offered, approved);
                landing();
              }}
            />
          {/if}
          <Action
            label={m.action_leave_running()}
            onclick={() => {
              ondrop(one.id);
              landing();
            }}
          />
        {/snippet}
        <Item
          state="stopped"
          eyebrow={asked.eyebrow}
          title={asked.title}
          prose={asked.prose}
          lines={{ named: asked.heading, said: offered.stops }}
          more={interrupting}
          actions={agreeing}
        />
      {/if}
    {/each}
  </div>
</Panel>

<style>
  .scope {
    padding: var(--sp-4) var(--panel-pad) 0;
  }

  .scope p {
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
</style>
