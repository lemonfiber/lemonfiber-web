<script lang="ts">
  import Action from "../components/Action.svelte";
  import Panel from "../components/Panel.svelte";
  import type { Freshness } from "../lib/freshness";
  import Stalled from "./Stalled.svelte";
  import { nowOf, type Channel } from "../lib/live";
  import type { Obstacle } from "../lib/obstacle";
  import * as m from "../paraglide/messages.js";
  import { rowsOf } from "../lib/rows";

  interface Props {
    /** The channels the channels read listed for the member, at least one. */
    channels: readonly Channel[];
    /** Watch one channel, by its id and its name. Left out, no channel is offered to watch. */
    onwatch?: ((id: string, name: string) => void) | undefined;
    /** Open the guide to them. */
    onguide: () => void;
    /** What stands in the way of live TV right now, where lemonfiber said so. Left out, nothing is said. */
    stalled?: Obstacle | undefined;
  }

  let { channels, onwatch, onguide, stalled }: Props = $props();

  const UNSTAMPED: Freshness = { kind: "never" };
</script>

<!--
  The live TV channels a member may watch, each with what is on it now.

  Every channel is one lemonfiber listed for them, with the programme it says
  is on it now; one they may not watch is never listed, so nothing here hides
  one. It is drawn only where there is a channel to show, and the guide is
  offered from it. Where live TV is not working right now, lemonfiber's words
  for it are said above the channels.
-->
<Panel stamped="quiet" title={m.member_live_title()} freshness={UNSTAMPED}>
  <Stalled obstacle={stalled} />
  <ul class="channels" aria-label={m.member_live_title()}>
    {#each rowsOf(channels, (channel) => channel.id) as { key, row: channel } (key)}
      <li class="channel">
        <p class="name">
          {#if channel.number !== undefined && channel.number !== null}
            <span class="number">{channel.number}</span>
          {/if}
          <span class="word">{channel.name}</span>
        </p>
        <p class="line"><span class="word">{nowOf(channel)}</span></p>
        {#if onwatch !== undefined}
          <Action
            label={m.member_live_watch({ name: channel.name })}
            onclick={() => {
              onwatch(channel.id, channel.name);
            }}
          />
        {/if}
      </li>
    {/each}
  </ul>
  <div class="guide">
    <Action label={m.member_live_guide()} onclick={onguide} />
  </div>
</Panel>

<style>
  .channels {
    display: grid;
    gap: var(--sp-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .channel {
    display: grid;
    gap: var(--sp-2);
    justify-items: start;
  }

  .name {
    display: flex;
    gap: var(--sp-2);
    margin: 0;
    font-weight: 600;
    font-size: var(--text-prose);
  }

  .number {
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .line {
    margin: 0;
    max-width: 62ch;
    font-size: var(--text-prose);
    color: var(--text);
  }

  .guide {
    margin-top: var(--sp-4);
  }

  .word {
    /* Its own element so the interpolation is this node's only content. */
    display: contents;
  }
</style>
