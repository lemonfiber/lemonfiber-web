<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Panel from "../../components/Panel.svelte";
  import Skeleton from "../../components/Skeleton.svelte";
  import Value from "../../components/Value.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import {
    exceptionLine,
    presetLines,
    raisedLine,
    type Alerts,
  } from "../../lib/alerts";
  import type { Freshness } from "../../lib/freshness";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { refusedBy } from "../../lib/refused";

  interface Props {
    /** What the operator is told about, or why it could not be read. */
    alerts: Reading<Alerts> | undefined;
    /** When this panel's source last answered. */
    freshness: Freshness;
  }

  let { alerts, freshness }: Props = $props();

  const told = $derived(alerts?.ok === true ? alerts.value : undefined);
  const problem = $derived(
    alerts?.ok === false ? refusedBy(alerts.problem) : undefined,
  );
</script>

<!--
  What the operator is told about: the preset in force and what it means, in
  lemonfiber's words, which sorts of thing the stack tells about as it is set
  up, and each kind of event set apart from it. Nothing here
  changes what is told.
-->
<Panel
  title={m.panel_alerts()}
  {freshness}
  reads="alerts"
  answer={alerts}
  flush
>
  <div class="scope">
    <p><Said text={m.alerts_prose()} /></p>
    {#if told === undefined && problem !== undefined}
      <Value state="unknown" absent={problem} />
    {:else if told === undefined}
      <Skeleton width="18rem" label={m.waiting_answer()} />
    {:else}
      {#each presetLines(told) as line, at (at)}
        <p>{line}</p>
      {/each}
      <p>{raisedLine(told)}</p>
      {#if told.exceptions.length === 0}
        <p><Said text={m.alerts_none()} /></p>
      {/if}
    {/if}
  </div>

  {#if told !== undefined && told.exceptions.length > 0}
    <ul class="exceptions" aria-label={m.alerts_said()}>
      {#each rowsOf(told.exceptions, (exception) => exception.kind) as { key, row: exception } (key)}
        <li><Said text={exceptionLine(exception)} /></li>
      {/each}
    </ul>
  {/if}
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
    overflow-wrap: anywhere;
  }

  .exceptions {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
    list-style: none;
  }

  .exceptions li {
    font-size: var(--text-prose);
    color: var(--muted);
    overflow-wrap: anywhere;
  }
</style>
