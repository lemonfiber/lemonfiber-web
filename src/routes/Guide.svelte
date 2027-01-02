<script lang="ts">
  import Action from "../components/Action.svelte";
  import Skeleton from "../components/Skeleton.svelte";
  import Value from "../components/Value.svelte";
  import Stalled from "./Stalled.svelte";
  import type { Heard } from "../api/member";
  import { whyNothing } from "../lib/untold";
  import { clockOf } from "../lib/instant";
  import { slotsOf, type Guide } from "../lib/live";
  import type { Obstacle } from "../lib/obstacle";
  import type { Instant } from "@lemonfiber/sdk-ts/contract";
  import * as m from "../paraglide/messages.js";
  import { rowsOf } from "../lib/rows";

  interface Props {
    /** The guide as lemonfiber answered it, or that it is being asked for. */
    guide: Heard<Guide> | "asking";
    /** The moment the guide is drawn from, in seconds since the Unix epoch. */
    now: Instant;
    /** Watch one channel, by its id and its name. Left out, no channel is offered to watch. */
    onwatch?: ((id: string, name: string) => void) | undefined;
    /** Put the guide away. */
    onclose: () => void;
    /** What stands in the way of live TV right now, where lemonfiber said so. Left out, nothing is said. */
    stalled?: Obstacle | undefined;
  }

  let { guide, now, onwatch, onclose, stalled }: Props = $props();

  /** Tells this guide's heading apart from any other on the page. */
  const uid = $props.id();

  /** Opens the guide over the page, and puts it away however it is closed. */
  function shown(dialog: HTMLDialogElement): () => void {
    dialog.showModal();
    const closed = (): void => {
      onclose();
    };
    dialog.addEventListener("close", closed);
    return () => {
      dialog.removeEventListener("close", closed);
      if (dialog.open) dialog.close();
    };
  }
</script>

<!--
  The guide to the live TV channels a member may watch, over the page.

  Every channel and every programme is lemonfiber's answer: each channel it
  lists, with its programmes in the order they start, and a gap wherever it
  left out a programme the member may not watch. The guide ends where the read
  says it does; nothing here widens, narrows or filters it. Where live TV is
  not working right now, lemonfiber's words for it are said above the guide.
-->
<dialog class="guide" aria-labelledby="{uid}-name" {@attach shown}>
  <header>
    <h2 id="{uid}-name">{m.member_guide_title()}</h2>
    <Action label={m.member_title_close()} onclick={onclose} />
  </header>
  <Stalled obstacle={stalled} />

  {#if guide === "asking"}
    <Skeleton width="16rem" label={m.waiting_answer()} />
  {:else if guide.at === "answered" && guide.value.channels.length > 0}
    {#each rowsOf(guide.value.channels, (channel) => channel.id) as { key, row: channel } (key)}
      {const slots = $derived(slotsOf(channel, now))}
      <section class="channel" aria-labelledby={`${uid}-${channel.id}`}>
        <div class="head">
          <h3 id={`${uid}-${channel.id}`}>
            {#if channel.number !== undefined && channel.number !== null}
              <span class="number">{channel.number}</span>
            {/if}
            <span class="word">{channel.name}</span>
          </h3>
          {#if onwatch !== undefined}
            <Action
              label={m.member_live_watch({ name: channel.name })}
              onclick={() => {
                onwatch(channel.id, channel.name);
              }}
            />
          {/if}
        </div>
        {#if slots.length > 0}
          <ol class="slots">
            {#each slots as slot, at (at)}
              <li class={["slot", { gap: slot.at === "gap" }]}>
                <span class="when">
                  <span class="word">
                    {m.member_guide_when({
                      starts: clockOf(slot.starts),
                      ends: clockOf(slot.ends),
                    })}
                  </span>
                </span>
                {#if slot.at === "gap"}
                  <span class="what">{m.member_guide_gap()}</span>
                {:else}
                  <span class="what">
                    <span class="word">{slot.title}</span>
                  </span>
                  {#if slot.certificate !== undefined}
                    <span class="rated">
                      <span class="word">{slot.certificate}</span>
                    </span>
                  {/if}
                {/if}
              </li>
            {/each}
          </ol>
        {:else}
          <p class="line">{m.member_guide_empty()}</p>
        {/if}
      </section>
    {/each}
  {:else if guide.at === "answered"}
    <Value state="known" absent={m.member_guide_none()} />
  {:else}
    <Value
      state="unknown"
      absent={whyNothing(guide, m.member_guide_unread())}
    />
  {/if}
</dialog>

<style>
  .guide {
    width: 100%;
    max-width: 100%;
    height: 100dvh;
    max-height: 100dvh;
    margin: 0;
    padding: var(--sp-4);
    color: var(--text);
    background: var(--paper);
    border: 0;
  }

  .guide::backdrop {
    background: var(--paper);
  }

  header,
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-3);
    margin-bottom: var(--sp-3);
  }

  h2 {
    margin: 0;
    font-family: var(--brandface);
    font-size: var(--text-unit);
    font-weight: 600;
  }

  h3 {
    display: flex;
    gap: var(--sp-2);
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .channel {
    padding: var(--sp-4) 0;
    border-top: 1px solid var(--line);
  }

  .number {
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .slots {
    display: grid;
    gap: var(--sp-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .slot {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-3);
    font-size: var(--text-prose);
  }

  .gap {
    color: var(--muted);
  }

  .when {
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }

  .what {
    overflow-wrap: anywhere;
  }

  .rated {
    color: var(--muted);
  }

  .line {
    margin: 0;
    font-size: var(--text-prose);
  }

  .word {
    /* Its own element so the interpolation is this node's only content. */
    display: contents;
  }
</style>
