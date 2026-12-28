<script lang="ts">
  import WayOut from "../../components/WayOut.svelte";
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Field from "../../components/Field.svelte";
  import Panel from "../../components/Panel.svelte";
  import Skeleton from "../../components/Skeleton.svelte";
  import Value from "../../components/Value.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import type { Freshness } from "../../lib/freshness";
  import { changeLines, type Values } from "../../lib/values";
  import { standingValue, type Valuer } from "../../lib/valuing";
  import { SWITCHED_OFF, SWITCHED_ON } from "../../lib/switched";
  import { BROWSER_PUSH, wakingOn } from "../../lib/waking";
  import { refusedBy, sentenceOf } from "../../lib/refused";
  import type { Waker } from "../waking.svelte";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** Every setting the stack reads, browser waking among them, or why they could not be read. */
    values: Reading<Values> | undefined;
    /** When this panel's source last answered. */
    freshness: Freshness;
    /** What changing the settings asks for, where this page may act. */
    valuer?: Valuer | undefined;
    /** What waking this browser asks for, and what came of it. */
    waker: Waker;
  }

  let { values, freshness, valuer, waker }: Props = $props();

  const titleId = $props.id();
  const offerId = `${titleId}-offer`;

  let name = $state("");
  const named = $derived(name.trim());

  const on = $derived(values?.ok === true ? wakingOn(values.value) : undefined);
  const problem = $derived(
    values?.ok === false ? refusedBy(values.problem) : undefined,
  );
  /** The reading of switching browser waking standing for a yes, and what the yes asks through. */
  const offered = $derived.by(() => {
    if (valuer === undefined) return undefined;
    const reading = standingValue(valuer.work);
    return reading?.doing === "settings-set" && BROWSER_PUSH in reading.values
      ? { acting: valuer, reading }
      : undefined;
  });

  /** Read what switching browser waking to `value` would come to, writing nothing. */
  function switching(acting: Valuer, value: string): void {
    acting.onask({ doing: "settings-set", values: { [BROWSER_PUSH]: value } });
  }
</script>

<!--
  Browser waking: whether the stack may wake a browser through its vendor's
  push service, as a phone is woken. The switch is read first: asked as a
  rehearsal it writes nothing and answers with what switching would come to,
  lemonfiber's note that a wake sent to a browser leaves the self-hosted
  posture through its vendor among it, drawn above the yes, and the yes carries
  the name that reading gave itself. While it is on, this browser is offered to
  be woken under a name the operator gives, and once registered it is listed
  with the phones that can be woken.
-->
<Panel title={m.panel_waking()} {freshness} flush>
  <div class="scope">
    <p><Said text={m.waking_prose()} /></p>
    {#if on === undefined && problem !== undefined}
      <Value state="unknown" absent={problem} />
    {:else if on === undefined}
      <Skeleton width="18rem" label={m.waiting_answer()} />
    {:else}
      <p><Said text={on ? m.waking_on() : m.waking_off()} /></p>
      {#if valuer !== undefined}
        {const acting = $derived(valuer)}
        <div class="acts">
          <Action
            acts="settings-set"
            label={on ? m.action_waking_off() : m.action_waking_on()}
            off={acting.busy}
            onclick={() => {
              switching(acting, on ? SWITCHED_OFF : SWITCHED_ON);
            }}
          />
        </div>
      {/if}
    {/if}
  </div>

  {#if offered !== undefined}
    {const { acting, reading } = $derived(offered)}
    <section class="part" aria-labelledby={offerId}>
      <h3 id={offerId}>{m.waking_offer_title()}</h3>
      <ul class="lines">
        {#each changeLines(reading.change) as line, at (at)}
          <li><Said text={line} /></li>
        {/each}
      </ul>
      <div class="acts">
        <Action
          label={m.action_waking_yes()}
          weight="firm"
          off={acting.busy}
          onclick={() => {
            acting.onask({
              doing: "settings-set",
              values: reading.values,
              offer: reading.offer,
            });
          }}
        />
      </div>
    </section>
  {/if}

  {#if on === true}
    <section class="part" aria-labelledby={titleId}>
      <h3 id={titleId}>{m.waking_browser_title()}</h3>
      {#if waker.wakeable}
        <Field
          label={m.waking_name()}
          value={name}
          oninput={(value: string) => {
            name = value;
          }}
        />
        <div class="acts">
          <Action
            label={m.action_waking_wake()}
            weight="firm"
            off={waker.busy || named === ""}
            onclick={() => {
              waker.onwake(named);
            }}
          />
        </div>
      {:else}
        <p><Said text={m.waking_unwakeable()} /></p>
      {/if}
      <div role="status" aria-label={m.waking_asked()}>
        {#if waker.said !== undefined}
          <p><Said text={sentenceOf(waker.said)} /></p>
          <WayOut told={waker.said} />
        {/if}
      </div>
    </section>
  {/if}
</Panel>

<style>
  .scope {
    display: grid;
    gap: var(--sp-2);
    padding: var(--sp-4) var(--panel-pad) var(--sp-3);
  }

  .part {
    display: grid;
    gap: var(--sp-2);
    justify-items: start;
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
  }

  p {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  h3 {
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
  }

  .lines {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .lines li {
    font-size: var(--text-prose);
    color: var(--muted);
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }
</style>
