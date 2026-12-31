<script lang="ts">
  import { onMount } from "svelte";
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import Said from "../../components/Said.svelte";
  import type { Reaching } from "../../api/asking";
  import type { Pausing } from "../../api/redeeming";
  import StartOffer from "../panels/StartOffer.svelte";
  import {
    agreedStart,
    unansweredStart,
    type Unanswered,
  } from "../../lib/offline";
  import { readingOf, titleOfDoing } from "../../lib/work";
  import { Abling } from "../abling.svelte";
  import { beyondBefore } from "../../lib/beyond";
  import { lossBefore } from "../../lib/losing";
  import { actedAt, standingAt } from "../../lib/able";
  import { Asked, Desk } from "../desk.svelte";
  import { holdEnterer } from "../enterers";
  import Wanting from "../panels/Wanting.svelte";
  import { entering } from "../../lib/entering";
  import { Listening } from "../listening.svelte";
  import { besideOf } from "../telling";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";

  interface Props {
    /** What reaching this run takes. */
    reaching: Reaching;
    /** What a refusal asks for. */
    onrefused: () => void;
    /** How the wait between one asking about a job and the next is taken. */
    pausing: Pausing;
    /** Leave for the console. */
    onopen: () => void;
  }

  let { reaching, onrefused, pausing, onopen }: Props = $props();

  const titleId = $props.id();

  /** Whether this screen is still being looked at. */
  let here = true;

  const desk = new Desk({
    reaching: () => reaching,
    pausing: () => pausing,
    onrefused: () => {
      onrefused();
    },
    here: () => here,
    settled: () => undefined,
  });

  /** Entering a secret a start left a service waiting for. */
  const enter = new Asked(desk, entering);
  holdEnterer(() => enter.asker);

  /** What the stack says while it starts and connects. */
  const stream = new Listening(() => reaching);

  /** The newest start asked for, where one was. */
  const started = $derived(desk.work.find((one) => one.doing === "up"));

  /** The newest start, where it waits for a yes to the parts it installs. */
  const waiting = $derived(
    started === undefined ? undefined : unansweredStart(started),
  );

  /** Whether the stack started, so there is something to connect. */
  const running = $derived(started?.at === "done" && waiting === undefined);

  const abling = new Abling({
    reaching: () => reaching,
    onrefused: () => {
      onrefused();
    },
  });

  /** Whether lemonfiber says a browser can play nothing here, once the stack runs. */
  const unset = $derived(
    standingAt(abling.able, actedAt("play")) === "unconfigured",
  );

  $effect(() => {
    if (running) void abling.read();
  });

  /** Say yes to the parts a start installs, which is the same start again. */
  function agree(unanswered: Unanswered, approved: readonly string[]): void {
    void desk.answer(unanswered, "up", agreedStart(unanswered, approved));
  }

  onMount(() => {
    stream.listen();
    return () => {
      here = false;
      stream.stop();
    };
  });
</script>

<!--
  Setup is written, and the stack is configured but neither running nor wired.
  Starting it pulls the images and runs every service, followed as the overview
  follows it. A start that installs parts of this build has started nothing
  until it is given a yes, which is asked here as the overview asks it.
  Connecting the services, as seeding does, is offered once the start has
  finished, since a stack that did not start has nothing to answer the calls.
  A pass that left a connection to be made is not called finished: it names each
  one, and connecting stays one press away. What the stack says while either runs
  stands beside its record.
  Once the stack runs, that a browser can play nothing here yet is said, where
  lemonfiber says so.
  The console is one press away throughout, and leaving early lands
  on the overview, where the same two controls are.
-->
<section class="written" aria-labelledby={titleId}>
  <h2 id={titleId}>{m.wizard_written_title()}</h2>
  <p class="prose"><Said text={m.wizard_written_prose()} /></p>
  <div class="acts">
    <Action
      label={m.action_wizard_start()}
      weight={running || waiting !== undefined ? undefined : "firm"}
      off={desk.busy || running || waiting !== undefined}
      onclick={() => {
        void desk.send("up", false, { forms: [] });
      }}
    />
    <Action
      label={m.action_wizard_connect()}
      weight={running ? "firm" : undefined}
      off={desk.busy || !running}
      onclick={() => {
        void desk.send("seed", false, {});
      }}
    />
    <Action label={m.action_wizard_open()} onclick={onopen} />
  </div>

  {#if unset}
    <p class="prose"><Said text={m.wizard_browser_unset()} /></p>
  {/if}

  <div class="records" role="status" aria-label={m.wizard_written_asked()}>
    {#each rowsOf(desk.work, (one) => one.id) as { key, row: one } (key)}
      {const said = $derived(readingOf(one))}
      {const unanswered = $derived(unansweredStart(one))}
      {#if unanswered === undefined}
        {#snippet wanting()}
          <Wanting work={one} />
        {/snippet}
        <Item
          state={said.state}
          eyebrow={said.eyebrow}
          title={titleOfDoing(one.doing, one.scoped)}
          prose={said.prose}
          lines={besideOf(one, stream.telling)}
          more={wanting}
        />
      {:else}
        <StartOffer
          {unanswered}
          inflight={desk.interrupting.of}
          loss={lossBefore(desk.work, one.id)}
          beyond={beyondBefore(desk.work, one.id)}
          busy={desk.busy}
          onstart={agree}
          onleave={() => {
            desk.drop(one.id);
          }}
        />
      {/if}
    {/each}
  </div>
</section>

<style>
  .written {
    display: grid;
    gap: var(--sp-4);
    justify-items: stretch;
    max-width: 72ch;
    overflow-wrap: anywhere;
  }

  h2 {
    margin: 0;
    font-size: var(--text-unit);
    font-weight: 700;
  }

  .prose {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }

  .records {
    display: grid;
  }
</style>
