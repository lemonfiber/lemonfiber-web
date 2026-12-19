<script lang="ts">
  import Banner from "../components/Banner.svelte";
  import Board from "./Board.svelte";
  import Findings from "./panels/Findings.svelte";
  import History from "./panels/History.svelte";
  import Mend from "./panels/Mend.svelte";
  import Readout from "./panels/Readout.svelte";
  import Support from "./panels/Support.svelte";
  import Survey from "./panels/Survey.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import { automationsReadout, type Automations } from "../lib/automations";
  import { bootReadout, type Boot } from "../lib/boot";
  import type { Sought } from "../lib/finding";
  import type { Freshness } from "../lib/freshness";
  import { healingReadout, type Healing } from "../lib/healing";
  import {
    dashboardsReadout,
    metricsReadout,
    type Metrics,
  } from "../lib/metrics";
  import { toldBy } from "../lib/readout";
  import { watcherReadout, type Watcher } from "../lib/watcher";
  import type { History as Changes } from "../lib/history";
  import type { Mender } from "../lib/mending";
  import type { Survey as Found } from "../lib/survey";
  import type { Mover } from "../lib/moving";
  import type { Tone } from "../lib/state";
  import type { Keeper, Saver } from "../lib/upkeep";
  import { gradingOf, toneOfOverall, type Grading } from "../lib/verdict";
  import type { Diagnosis, Overall } from "../lib/wire";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** What the checks found, or why they could not be asked. */
    diagnosis: Reading<Diagnosis> | undefined;
    /** When this screen's source last answered. */
    freshness: Freshness;
    /**
     * Everything lemonfiber changed, or why it could not be read. Left out
     * until it answers.
     */
    history?: Reading<Changes> | undefined;
    /**
     * What is already on this machine that is not lemonfiber's, or why it
     * could not be read. Left out until it answers.
     */
    survey?: Reading<Found> | undefined;
    /**
     * What acting on what is already here asks for. Left out where nothing
     * answers it.
     */
    mover?: Mover | undefined;
    /**
     * What can be asked about what the checks found. Left out where nothing
     * answers it, which draws the findings alone.
     */
    mender?: Mender | undefined;
    /**
     * What can be asked for somebody helping with this machine. Left out where
     * nothing answers it.
     */
    keeper?: Keeper | undefined;
    /** What handing a written bundle to the browser asks for. */
    saver?: Saver | undefined;
    /**
     * When this machine last started and what the check after it came to, or
     * why it could not be read. Left out until it answers.
     */
    boot?: Reading<Boot> | undefined;
    /**
     * What watches the stack from outside it, or why it could not be read.
     * Left out until it answers.
     */
    watcher?: Reading<Watcher> | undefined;
    /**
     * The self-healing of stuck downloads, or why it could not be read. Left
     * out until it answers.
     */
    healing?: Reading<Healing> | undefined;
    /**
     * Each automation the stack runs and whether it works, or why it could not
     * be read. Left out until it answers.
     */
    automations?: Reading<Automations> | undefined;
    /**
     * Where the metrics pipeline stands, or why it could not be read. Left out
     * until it answers.
     */
    metrics?: Reading<Metrics> | undefined;
    /**
     * What following an unhealthy download to its trace asks for. Left out
     * where nothing answers it.
     */
    onfollow?: ((sought: Sought) => void) | undefined;
    /**
     * What opening a metrics dashboard where it is drawn asks for. Left out
     * where nothing answers it, which leaves the browser to follow the link.
     */
    onopen?: ((path: string, event: MouseEvent) => void) | undefined;
  }

  let {
    diagnosis,
    freshness,
    history,
    survey,
    mover,
    mender,
    keeper,
    saver,
    boot,
    watcher,
    healing,
    automations,
    metrics,
    onfollow,
    onopen,
  }: Props = $props();

  const started = $derived(toldBy(boot, bootReadout));
  const watched = $derived(toldBy(watcher, watcherReadout));
  const healed = $derived(toldBy(healing, healingReadout));
  const automated = $derived(toldBy(automations, automationsReadout));
  const gathered = $derived(toldBy(metrics, metricsReadout));
  const drawn = $derived(toldBy(metrics, dashboardsReadout));

  /** The run's own grading, and how loudly it is drawn. */
  const graded = $derived(
    diagnosis?.ok === true ? banner(diagnosis.value.overall) : undefined,
  );

  /** What the banner says for a grading, and the weight it says it with. */
  function banner(overall: Overall): Grading & { readonly tone: Tone } {
    return { ...gradingOf(overall), tone: toneOfOverall(overall) };
  }
</script>

<!--
  What every check found, and what the run of them came to.

  The banner is the run's own grading rather than a reading of the findings
  below it. Counting failures here would be a second grading competing with the
  server's, and the two would disagree the moment a check stops being counted
  the way this page counts it.

  A run nobody has answered yet has no grading, so there is no banner — an empty
  one would be a claim about a run that has not happened.

  What can be done about the findings stands under them, so what is on offer is
  read after what it is for. Starting with the machine, what watches the stack
  from outside, the self-healing of stuck downloads, the automations the
  stack runs and the metrics pipeline follow, then everything
  lemonfiber changed, then what else is on this machine.
  Gathering what somebody helping would need comes last, being what is left
  when nothing here puts it right.
-->
<Board>
  {#if graded !== undefined}
    <Banner tone={graded.tone} lead={graded.lead} prose={graded.prose} />
  {/if}

  <Findings
    {diagnosis}
    {freshness}
    title={m.panel_findings()}
    reads="checks"
    absent={m.checks_none()}
  />

  {#if mender !== undefined}
    <Mend {mender} {diagnosis} {freshness} />
  {/if}

  {#if started !== undefined}
    <Readout
      title={m.panel_boot()}
      reads="boot"
      prose={m.boot_prose()}
      named={m.boot_said()}
      readout={started}
      {freshness}
    />
  {/if}
  {#if watched !== undefined}
    <Readout
      title={m.panel_watcher()}
      reads="watcher"
      prose={m.watcher_prose()}
      named={m.watcher_said()}
      readout={watched}
      {freshness}
    />
  {/if}
  {#if healed !== undefined}
    <Readout
      title={m.panel_queue()}
      reads="queue"
      prose={m.queue_prose()}
      named={m.queue_said()}
      readout={healed}
      {freshness}
      {onfollow}
    />
  {/if}
  {#if automated !== undefined}
    <Readout
      title={m.panel_automations()}
      reads="automations"
      prose={m.automations_prose()}
      named={m.automations_said()}
      readout={automated}
      {freshness}
    />
  {/if}
  {#if gathered !== undefined}
    <Readout
      title={m.panel_metrics()}
      reads="metrics"
      prose={m.metrics_prose()}
      named={m.metrics_said()}
      readout={gathered}
      {freshness}
    />
  {/if}
  {#if drawn !== undefined}
    <Readout
      title={m.panel_dashboards()}
      reads="metrics"
      prose={m.metrics_dashboards_prose()}
      named={m.metrics_dashboards_said()}
      readout={drawn}
      {freshness}
      {onopen}
    />
  {/if}

  {#if history !== undefined}
    <History {history} {freshness} />
  {/if}
  {#if survey !== undefined}
    <Survey {survey} {freshness} {mover} />
  {/if}
  {#if keeper !== undefined}
    <Support {keeper} {freshness} {saver} />
  {/if}
</Board>
