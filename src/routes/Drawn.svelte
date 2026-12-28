<script lang="ts">
  import Board from "./Board.svelte";
  import DataTable from "../components/DataTable.svelte";
  import Panel from "../components/Panel.svelte";
  import Said from "../components/Said.svelte";
  import Segmented from "../components/Segmented.svelte";
  import Value from "../components/Value.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import {
    TALL,
    WIDE,
    draws,
    figure,
    lineOf,
    rangesWithin,
    seriesName,
    summary,
    type Dashboard,
    type Drawn,
  } from "../lib/drawing";
  import type { Freshness } from "../lib/freshness";
  import { pathOf } from "../lib/places";
  import type { Column, Row } from "../lib/table";
  import { refusedBy } from "../lib/refused";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** The dashboard the address names. */
    named: string;
    /** The dashboard drawn, or why it could not be. Left out until it answers. */
    dashboard: Reading<Dashboard> | undefined;
    /** How many days the store keeps, where the metrics reading said. */
    keep?: number | undefined;
    /** When the dashboard last answered. */
    freshness: Freshness;
    /** What drawing the dashboard over another range, in whole seconds, asks for. */
    onrange?: ((name: string, seconds: number) => void) | undefined;
    /**
     * What going back to the checks asks for. Left out where nothing answers
     * it, which leaves the browser to follow the link.
     */
    onback?: ((path: string, event: MouseEvent) => void) | undefined;
  }

  let { named, dashboard, keep, freshness, onrange, onback }: Props = $props();

  const drawn = $derived(dashboard?.ok === true ? dashboard.value : undefined);
  const ranges = $derived(rangesWithin(keep, drawn?.range));
  const back = pathOf("checks");

  /** The read a dashboard is drawn from. */
  const DRAWN_FROM = "metrics/dashboards/{name}";

  const columns: readonly Column[] = [
    { head: m.drawn_series() },
    { head: m.drawn_latest(), kind: "figure" },
    { head: m.drawn_lowest(), kind: "figure" },
    { head: m.drawn_highest(), kind: "figure" },
  ];

  /** Each series of a panel as a row of the words that stand for its chart. */
  function rows(panel: Drawn): readonly Row[] {
    return panel.series.flatMap((series, at) => {
      const summed = summary(series);
      if (summed === undefined) return [];
      return [
        {
          kind: "answered" as const,
          key: String(at),
          cells: [
            { kind: "words" as const, text: seriesName(series) },
            { kind: "words" as const, text: figure(summed.latest) },
            { kind: "words" as const, text: figure(summed.lowest) },
            { kind: "words" as const, text: figure(summed.highest) },
          ],
        },
      ];
    });
  }
</script>

<!--
  One metrics dashboard, drawn over the range the operator chose.

  Each panel is a chart and, beside it, a table saying what the chart says: for
  each series its labels, its latest, its lowest and its highest value. The
  chart is a picture of the table and is hidden from a screen reader, which is
  read the table instead, so nothing the chart shows is shown to sight alone.

  A panel whose query was refused says why, and one that drew nothing says so,
  rather than drawing an empty frame a reader could take for a flat line.
-->
<Board>
  <Panel
    title={drawn?.title ?? named}
    {freshness}
    reads={DRAWN_FROM}
    answer={dashboard}
  >
    <div class="scope">
      <a class="back" href={back} onclick={(event) => onback?.(back, event)}>
        {m.drawn_back()}
      </a>
      <p><Said text={m.drawn_prose()} /></p>
      {#if dashboard === undefined}
        <Value state="unknown" />
      {:else if !dashboard.ok}
        <Value state="unknown" absent={refusedBy(dashboard.problem)} />
      {:else}
        <div class="ranges">
          <Segmented
            label={m.drawn_range()}
            options={ranges.map((range) => ({
              value: String(range.seconds),
              label: range.label(),
            }))}
            selected={String(dashboard.value.range)}
            onselect={(value) => onrange?.(named, Number(value))}
          />
        </div>
      {/if}
    </div>
  </Panel>

  {#each drawn?.panels ?? [] as panel, at (at)}
    <Panel title={panel.title} {freshness}>
      <div class="scope">
        <p class="query"><code>{panel.query}</code></p>
        {#if panel.why !== undefined && panel.why !== null}
          <p><Said text={m.drawn_refused({ why: panel.why })} /></p>
        {:else if !draws(panel)}
          <p><Said text={m.drawn_nothing()} /></p>
        {:else}
          <svg
            class="chart"
            viewBox={`0 0 ${String(WIDE)} ${String(TALL)}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {#each panel.series as series, line (line)}
              <path
                class={[
                  "line",
                  { second: line % 3 === 1, third: line % 3 === 2 },
                ]}
                d={lineOf(series, panel)}
              />
            {/each}
          </svg>
          <DataTable label={panel.title} {columns} rows={rows(panel)} />
        {/if}
      </div>
    </Panel>
  {/each}
</Board>

<style>
  .scope {
    display: grid;
    gap: var(--sp-3);
    padding: var(--sp-4) var(--panel-pad) var(--sp-3);
  }

  p {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  .query code {
    font-family: var(--mono);
    overflow-wrap: anywhere;
  }

  .ranges {
    justify-self: start;
    max-width: 100%;
    overflow-x: auto;
  }

  .back {
    justify-self: start;
    font-size: var(--text-prose);
    font-weight: 600;
    color: var(--text);
    text-decoration: underline;
  }

  .chart {
    width: 100%;
    height: 10rem;
    border-bottom: 1px solid var(--line);
  }

  .line {
    fill: none;
    stroke: var(--fiber-deep);
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }

  .line.second {
    stroke: var(--ok);
    stroke-dasharray: 6 3;
  }

  .line.third {
    stroke: var(--alarm);
    stroke-dasharray: 2 3;
  }
</style>
