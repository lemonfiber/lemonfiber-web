<script lang="ts">
  import ShowAll from "../../components/ShowAll.svelte";
  import Said from "../../components/Said.svelte";
  import Described from "../../components/Described.svelte";
  import DataTable from "../../components/DataTable.svelte";
  import Panel from "../../components/Panel.svelte";
  import Skeleton from "../../components/Skeleton.svelte";
  import StateTag from "../../components/StateTag.svelte";
  import Value from "../../components/Value.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import type { Freshness } from "../../lib/freshness";
  import type { Column, Row } from "../../lib/table";
  import {
    namesOf,
    servicesOf,
    wordOfNeed,
    type Forms,
    type Stack,
  } from "../../lib/wire";
  import { isServiceState, stateOfService } from "../../lib/serving";
  import { listed } from "../../lib/listed";
  import {
    describedWants,
    givingLine,
    secretsWanted,
    waitingWords,
  } from "../../lib/waiting";
  import type { Enterer } from "../../lib/entering";
  import Entering from "./Entering.svelte";
  import Entered from "./Entered.svelte";
  import { Shortening } from "../../lib/shortening.svelte";
  import { markedFirst, markLines, markOn, markTag } from "../../lib/marked";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { refusedBy } from "../../lib/refused";

  interface Props {
    /** What each service is doing, or why it could not be asked. */
    programs: Reading<Stack> | undefined;
    /**
     * Every form the stack declares, which is where the names of the forms a
     * service runs for come from.
     */
    forms: Reading<Forms> | undefined;
    /** When this panel's source last answered. */
    freshness: Freshness;
    /** What entering a secret a service waits for asks for, where this page may act. */
    enterer?: Enterer | undefined;
  }

  let { programs, forms, freshness, enterer }: Props = $props();

  const columns: readonly Column[] = [
    { head: m.head_program() },
    { head: m.head_forms() },
    { head: m.head_state(), kind: "control" },
  ];

  const reading = $derived(programs?.ok === true ? programs.value : undefined);
  const marked = $derived(markedFirst(reading?.marked ?? []));
  const services = $derived(
    reading === undefined ? undefined : marksFirst(servicesOf(reading)),
  );
  const declared = $derived(forms?.ok === true ? forms.value.forms : undefined);
  const running = $derived(
    reading === undefined ? undefined : namesOf(reading.active_forms, declared),
  );
  const left = $derived(reading?.filtered ?? []);
  const held = $derived(reading?.waiting ?? []);
  const giving = $derived(givingLine(held));
  const problem = $derived(
    programs?.ok === false ? refusedBy(programs.problem) : undefined,
  );
  const anyServed = $derived(services !== undefined && services.length > 0);

  /** The names of the forms named here, as one run of words. */
  function named(ids: readonly string[]): string {
    return listed(namesOf(ids, declared));
  }

  /**
   * The services, those carrying a mark first in the order the marks are
   * listed, then the rest as they were read.
   */
  function marksFirst<T extends { readonly id: string }>(
    listed: readonly T[],
  ): readonly T[] {
    const first = marked.flatMap((mark) =>
      listed.filter((service) => service.id === mark.service),
    );
    return [...first, ...listed.filter((one) => !first.includes(one))];
  }

  /** The tag a service's mark sets after its name, where it carries one. */
  function tagOf(id: string): string | undefined {
    const mark = markOn(marked, id);
    return mark === undefined ? undefined : markTag(mark);
  }

  /** What a service is called, by its id, where the reading lists it. */
  function calledOf(id: string): string {
    return reading?.services.find((one) => one.id === id)?.name ?? id;
  }

  /** Whether every program is listed, or only the first few. */
  const short = new Shortening();
</script>

<!--
  Every service the reading names, what each of them is doing, and the forms it
  is running for.

  The forms running stand above the table, so the table is read as what those
  forms came to. A service two of them share is one row naming both, since it is
  one service, and stopping one of the two leaves it running for the other.

  The tag in the last column is one of five drawings, so the five are declared
  once and a row reaches for the one its state names. A cell takes a snippet
  that is given nothing, which is what a row of a table can supply from data.

  Each service a proof it owed did not hold for carries a mark: its row comes
  first, those left running before those stopped again, with a tag saying
  which, and under the table each mark is told in full, since a service
  stopped again may have no row. Which proofs did not hold, and why one left
  running could not be stopped, is the operator's alone, and a mark read
  without them says so.

  Under the table stand the services the forms asked for and the configuration
  left out, each with what it would need and which forms asked for it. They are
  kept out of the table rather than drawn in it as stopped: a service left out
  on purpose is the operator's own setting being honoured, and a row saying it
  is down would report that setting as a fault.

  Under those stand the services held back until the operator gives what they
  need to start, each with everything it waits for and never a value, and a
  box each secret it waits for is entered in, then how a setting is given, in
  the words status says them in.
-->
{#snippet asKnown()}
  <StateTag state="known" />
{/snippet}
{#snippet asQuiet()}
  <StateTag state="quiet" />
{/snippet}
{#snippet asUnknown()}
  <StateTag state="unknown" />
{/snippet}
{#snippet asStopped()}
  <StateTag state="stopped" />
{/snippet}
{#snippet asPart()}
  <StateTag state="part" />
{/snippet}

<Panel
  title={m.panel_programs()}
  {freshness}
  reads="services"
  answer={programs}
  flush={anyServed}
>
  {#if running !== undefined}
    <div class={["running", { inset: !anyServed }]}>
      <p class="eyebrow">{m.programs_forms_running()}</p>
      {#if running.length > 0}
        <ul class="forms">
          {#each running as name, at (at)}
            <li><span class="named">{name}</span></li>
          {/each}
        </ul>
      {:else}
        <p class="none"><Said text={m.programs_forms_none()} /></p>
      {/if}
    </div>
  {/if}

  {#if services !== undefined && anyServed}
    <DataTable
      label={m.panel_programs()}
      {columns}
      rows={short.of(services).map((service): Row => ({
        kind: "answered",
        key: service.id,
        cells: [
          {
            kind: "words",
            text: service.name,
            emphasis: "lead",
            mark: tagOf(service.id),
          },
          service.forms.length > 0
            ? { kind: "words", text: named(service.forms) }
            : { kind: "words", text: m.programs_no_form(), emphasis: "quiet" },
          isServiceState(service.state)
            ? {
                kind: "drawn",
                draw: {
                  known: asKnown,
                  quiet: asQuiet,
                  unknown: asUnknown,
                  stopped: asStopped,
                  part: asPart,
                }[stateOfService(service.state)],
              }
            : { kind: "words", text: m.said_unrecognised() },
        ],
      }))}
    />
    <ShowAll items={services} shortening={short} />
  {:else if services !== undefined}
    <Value state="unknown" absent={m.programs_none()} />
  {:else if problem !== undefined}
    <Value state="unknown" absent={problem} />
  {:else}
    <Skeleton width="12rem" label={m.waiting_answer()} />
  {/if}

  {#if marked.length > 0}
    <div class="aside">
      <p class="eyebrow">{m.marked_heading()}</p>
      <ul class="listed">
        {#each rowsOf(marked, (mark) => mark.service) as { key, row: mark } (key)}
          <li>
            <span class="named">{calledOf(mark.service)}</span>
            {#each markLines(mark, calledOf(mark.service)) as line, at (at)}
              <span class="because"><Said text={line} /></span>
            {/each}
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if left.length > 0}
    <div class="aside">
      <p class="eyebrow">{m.programs_left_out()}</p>
      <p class="prose"><Said text={m.programs_left_out_prose()} /></p>
      <ul class="listed">
        {#each rowsOf(left, (one) => one.id) as { key, row: one } (key)}
          <li>
            <span class="named">{one.name}</span>
            <span class="because">{wordOfNeed(one.needs)}</span>
            <span class="because">
              {m.programs_asked_by({ forms: named(one.forms) })}
            </span>
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if held.length > 0}
    <div class="aside">
      <p class="eyebrow">{m.waits_heading()}</p>
      <ul class="listed">
        {#each rowsOf(held, (one) => one.service) as { key, row: one } (key)}
          <li>
            <span class="because">{waitingWords(one)}</span><Described
              entries={describedWants(one)}
            />{#if enterer !== undefined}
              {#each rowsOf(secretsWanted(one), (secret) => secret) as { key, row: secret } (key)}
                <Entering {secret} {enterer} />
              {/each}
            {/if}
          </li>
        {/each}
      </ul>
      {#if giving !== undefined}
        <p class="prose giving"><Said text={giving} /></p>
      {/if}
    </div>
  {/if}
  {#if enterer !== undefined}
    <Entered {enterer} />
  {/if}
</Panel>

<style>
  /* The panel is flush for the table, so this states the inset the table rows
     carry for themselves, and a rule sets it apart from the first of them. */
  .running {
    padding: var(--sp-4) var(--panel-pad);
    border-bottom: 1px solid var(--line);
  }

  /* Without the table the panel sets its own inset, and nothing sits under the
     line for the rule to part it from. */
  .running.inset {
    padding: 0 0 var(--sp-4);
    border-bottom: none;
  }

  /* The panel is flush for the table above, so this states the inset the table
     rows carry for themselves, and a rule sets it apart from the last of them. */
  .aside {
    padding: var(--sp-4) var(--panel-pad);
    border-top: 1px solid var(--line);
  }

  .forms {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2) var(--sp-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .none,
  .prose {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  .prose {
    margin-bottom: var(--sp-3);
  }

  .giving {
    margin: var(--sp-3) 0 0;
  }

  .eyebrow {
    margin: 0 0 var(--sp-2);
    font-size: var(--text-eyebrow);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: var(--tracking-eyebrow);
    color: var(--faint);
  }

  .listed {
    display: grid;
    gap: var(--sp-2);
    margin: 0;
    padding: 0;
    list-style: none;
    max-width: 76ch;
  }

  .named {
    font-size: var(--text-item);
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .because {
    display: block;
    font-size: var(--text-prose);
    color: var(--muted);
  }
</style>
