<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import { drawnOffer, standingRevoke, type Revoker } from "../../lib/revoking";
  import { readingOf, titleOfDoing } from "../../lib/work";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** What the credentials panel asks for, and what came of it. */
    revoker: Revoker;
  }

  let { revoker }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();

  const titleId = $props.id();

  /** The region the records sit in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /** Put the reader where what they asked for is answered. */
  function landing(): void {
    asked.focus();
  }

  const offered = $derived(standingRevoke(revoker.work));
  const parted = $derived(revoker.work.length > 0);
</script>

<!--
  What ending a grant or replacing the internal certificate would do, and what
  each came to. Each is read first: asked bare it changes nothing and answers
  with what it would do, drawn above its yes, and the yes carries the name that
  reading gave itself.
-->
<div
  class={["asked", { parted }]}
  role="status"
  aria-label={m.credential_readings_asked()}
  tabindex="-1"
  bind:this={asked}
>
  {#if offered !== undefined}
    {const reading = $derived(offered)}
    {const drawn = $derived(drawnOffer(reading))}
    {#key reading.offer}
      <section class="offer" aria-labelledby={titleId}>
        <h3 id={titleId}>{drawn.title}</h3>
        <p class="prose">
          <Said text={drawn.prose} />
        </p>
        <ul class="lines">
          {#each drawn.lines as line, at (at)}
            <li><Said text={line} /></li>
          {/each}
        </ul>
        <div class="acts">
          <Action
            acts={reading.doing}
            label={drawn.yes}
            weight="firm"
            off={revoker.busy}
            onclick={() => {
              revoker.onask(drawn.agreed);
              landing();
            }}
          />
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              revoker.ondrop(reading.id);
              landing();
            }}
          />
        </div>
      </section>
    {/key}
  {/if}

  {#each rowsOf(revoker.work, (one) => one.id) as { key, row: one } (key)}
    {const said = $derived(readingOf(one))}
    {#snippet dropping()}
      <Action
        label={m.action_hide_record()}
        onclick={() => {
          revoker.ondrop(one.id);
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

<style>
  .offer {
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

  .lines {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .lines li,
  .prose {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }

  /* The rule appears only when there is something under it, so a panel nobody
     has asked anything of ends at its own border rather than at a spare line. */
  .parted {
    border-top: 1px solid var(--line);
  }

  /* Focus is put here after a reading is asked for, and it is not a place the
     tab order stops at, so the ring would mark somewhere nobody steered to. */
  .asked:focus {
    outline: none;
  }
</style>
