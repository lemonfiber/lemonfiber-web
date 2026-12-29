<script lang="ts">
  import Action from "../components/Action.svelte";
  import Banner from "../components/Banner.svelte";
  import Attention from "./panels/Attention.svelte";
  import Coming from "./panels/Coming.svelte";
  import Door from "./panels/Door.svelte";
  import Forms from "./panels/Forms.svelte";
  import Hosting from "./panels/Hosting.svelte";
  import Household from "./panels/Household.svelte";
  import Playing from "./panels/Playing.svelte";
  import Programs from "./panels/Programs.svelte";
  import Rehearsal from "./panels/Rehearsal.svelte";
  import Running from "./panels/Running.svelte";
  import Scheduled from "./panels/Scheduled.svelte";
  import Space from "./panels/Space.svelte";
  import Standing from "./panels/Standing.svelte";
  import Told from "./panels/Told.svelte";
  import Tunnel from "./panels/Tunnel.svelte";
  import Waiting from "./panels/Waiting.svelte";
  import WhatsNew from "./panels/WhatsNew.svelte";
  import Board from "./Board.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import {
    saidOfFlow,
    saidOfTelemetry,
    toneOfFlow,
    toneOfTelemetry,
    type Flow,
  } from "../lib/flow";
  import type { Freshness } from "../lib/freshness";
  import type { Hoster } from "../lib/hosting";
  import type { Shown } from "./newsroom.svelte";
  import type { Playing as Watched } from "../lib/playing";
  import type { Hosted } from "../lib/removed";
  import type { Runner } from "../lib/scheduling";
  import type { Enterer } from "../lib/entering";
  import type { Moment, Stack } from "../lib/wire";
  import type { Controls } from "../lib/work";
  import { holdEnterer } from "./enterers";
  import { holdMarks } from "./marking";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** What the whole stack amounts to, from the reading of it. */
    stack: Reading<Stack> | undefined;
    /** What each service is doing, from the reading of them. */
    programs: Reading<Stack> | undefined;
    /** The newest moment the live connection delivered. */
    moment: Moment | undefined;
    /** What the live connection is doing. */
    flow: Flow;
    /** Whether alerts raised while the connection was broken may be missing. */
    missing?: boolean | undefined;
    /** When the two readings last answered. */
    read: Freshness;
    /** When the live connection last delivered. */
    live: Freshness;
    /** What can be asked of the stack, and what has come of asking. */
    controls: Controls;
    /**
     * What this machine keeps running, and what can be asked about it. Left
     * out where nothing answers it, which draws the screen without it.
     */
    hosting?:
      | {
          readonly hoster: Hoster;
          readonly hosted: Reading<Hosted> | undefined;
        }
      | undefined;
    /**
     * What the media server is playing now, or why it could not be read. Left
     * out until it answers.
     */
    playing?: Reading<Watched> | undefined;
    /**
     * What is new since this browser last looked, what it saw, and taking it
     * all as seen. Left out until the news read answers.
     */
    news?: Shown | undefined;
    /**
     * What running a run-and-exit service now asks for, and what came of it.
     * Left out where nothing can be asked, which draws the services alone.
     */
    runner?: Runner | undefined;
    /**
     * What entering a secret a service is held back waiting for asks for, and
     * what came of it. Left out where nothing can be asked.
     */
    enterer?: Enterer | undefined;
    /**
     * What asking for the live connection again does. Omitted while something
     * is still opening it, which is a connection with nothing to press.
     */
    onretry?: (() => void) | undefined;
  }

  let {
    stack,
    programs,
    moment,
    flow,
    missing = false,
    read,
    live,
    controls,
    hosting,
    playing,
    news,
    runner,
    enterer,
    onretry,
  }: Props = $props();

  holdMarks(() => programs);
  holdEnterer(() => enterer);

  const said = $derived(saidOfFlow(flow));
  const graded = $derived(moment === undefined ? read : live);
  const tunnel = $derived(
    moment === undefined ? undefined : (moment.vpn ?? null),
  );

  /** The records the other panels on this screen draw. */
  const elsewhere = $derived([
    ...(hosting?.hoster.work ?? []),
    ...(enterer?.work ?? []),
    ...(runner?.work ?? []),
  ]);
</script>

<!--
  The operator's first screen: what the stack amounts to, what it is holding, and
  what has stopped.

  Two sources fill it and neither waits for the other. The readings answer once
  and give the screen something to draw before any connection is open; the live
  connection replaces what it can as it arrives. Each panel stamps whichever of
  the two filled it, so one of them falling behind is visible in the panels it
  fed and nowhere else.

  The banner speaks for the connection rather than for any panel. A screen whose
  figures were true a minute ago is a claim about the whole screen, and a panel
  cannot make it. Where nothing is opening the connection any more it carries the
  one control that asks for it, since a screen saying contact was lost and
  offering nothing to press leaves reloading the page as the only way back.

  A second banner speaks for lemonfiber's own reach, which is a different fact
  from this page's reach to lemonfiber and can fail while that one is carrying.
  A stream arriving on time with nothing behind it is exactly the screen that
  would otherwise read as current, so the reading lemonfiber sends about itself
  is drawn rather than inferred from the stream that carried it.

  What is new since this browser last looked stands directly under the
  grading: the problems, requests and updates that arrived while nobody was
  reading, which the menu marks on the screens that hold them.

  The tunnel stands under that. It is the one thing on this
  screen with consequences outside the machine, and its panel is left out
  altogether where no tunnel is configured — a permanently red panel for a
  choice somebody made on purpose is a fault reported against the operator.

  The two panels that act sit under the two that grade, so what is on offer is
  read after what it is for. The forms come first of the two: what the controls
  reach is chosen there, and a control read before the thing it acts on is a
  control read without its subject. Between them stands what starting the form
  chosen would come to, so it is read before the control that starts it. What
  this machine keeps running when no terminal is open follows them, because
  the guard among those is started against the same choice.

  What the operator has already been told stands under what needs them now. It
  is the one channel that reaches them without anything having been set up, so
  it is on the screen whether or not a phone or a chat room was ever wired to
  it; and it holds what has ended as well as what is running, which is what the
  panel above it does not, so the two are read in that order rather than mixed.

  The door and the house stand together under what needs the operator, and are
  the household's side of the same stack: the one address to hand somebody who
  lives here, and what the people who were handed it are waiting on. A request
  nobody has ruled on is waiting on the operator as much as a stalled import is,
  and it appears nowhere else on this screen.

  What runs and exits on a schedule follows the programs kept running, apart
  from them because its standing is how its last run ended rather than what it
  is doing now. It is left out where the stack runs nothing on a schedule.
-->
<Board>
  {#if said !== undefined}
    {#snippet again()}
      <Action label={m.action_try_again()} onclick={onretry} />
    {/snippet}
    <Banner
      tone={toneOfFlow(flow)}
      lead={said.lead}
      prose={said.prose}
      actions={onretry === undefined ? undefined : again}
    />
  {/if}

  {#if moment !== undefined}
    {const reach = $derived(saidOfTelemetry(moment.telemetry))}
    {#if reach !== undefined}
      <Banner
        tone={toneOfTelemetry(moment.telemetry)}
        lead={reach.lead}
        prose={reach.prose}
      />
    {/if}
  {/if}

  <div class="pair">
    <Standing {stack} health={moment?.health} freshness={graded} />
    <Space disk={moment?.storage} freshness={live} />
  </div>

  {#if news !== undefined}
    <WhatsNew
      news={news.told}
      noticed={news.noticed}
      freshness={read}
      onseen={news.onseen}
    />
  {/if}

  {#if tunnel !== null}
    <Tunnel {tunnel} freshness={live} />
  {/if}

  <Forms
    forms={controls.forms}
    chosen={controls.chosen}
    onchoose={controls.onchoose}
    freshness={read}
  />

  <Rehearsal
    forms={controls.forms}
    chosen={controls.chosen}
    preview={controls.preview}
    {programs}
    freshness={controls.previewed}
  />

  <Running {...controls} freshness={live} {elsewhere} />

  {#if playing !== undefined}
    <Playing {playing} freshness={read} />
  {/if}

  {#if hosting !== undefined}
    <Hosting
      hosted={hosting.hosted}
      chosen={controls.chosen}
      hoster={hosting.hoster}
      freshness={read}
    />
  {/if}

  <Attention stuck={moment?.stuck} freshness={live} />

  <Told alerts={moment?.alerts} freshness={live} {missing} />

  <Door door={moment?.door} freshness={live} />

  <Household household={moment?.household} freshness={live} />

  <Programs {programs} forms={controls.forms} freshness={read} {enterer} />

  {#if moment !== undefined && moment.scheduled.length > 0}
    <Scheduled scheduled={moment.scheduled} freshness={live} {runner} />
  {/if}

  <div class="pair">
    <Coming transfers={moment?.transfers} freshness={live} />
    <Waiting queues={moment?.queue} freshness={live} />
  </div>
</Board>

<style>
  /* Each of the two is allowed to be narrower than the widest thing inside it,
     for the reason the column that holds them both states. */
  .pair > :global(*) {
    min-width: 0;
  }

  /* Two panels of equal weight, stacked until there is room for both. The
     tracks are floored at nothing rather than at their contents, so a panel
     that cannot fit shrinks instead of taking the page sideways. */
  .pair {
    display: grid;
    gap: var(--sp-4);
  }

  @media (min-width: 62rem) {
    .pair {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
  }
</style>
