<script lang="ts">
  import Guide from "./Guide.svelte";
  import OnNow from "./OnNow.svelte";
  import Player from "./Player.svelte";
  import { readied } from "../api/streaming";
  import type { Heard } from "../api/member";
  import type { Channel, Guide as Guided } from "../lib/live";
  import type { Screen } from "./screening.svelte";
  import type { Obstacle } from "../lib/obstacle";
  import type { Instant } from "@lemonfiber/sdk-ts/contract";

  interface Props {
    /** The channels the channels read listed for the member. */
    listed: readonly Channel[];
    /** The guide, where it is open: as lemonfiber answered it, or being asked for. */
    guide: Heard<Guided> | "asking" | undefined;
    /** Where watching a channel stands, where one is being watched. */
    screen: Screen | undefined;
    /** The moment the guide is drawn from, in seconds since the Unix epoch. */
    now: Instant;
    /** Watch one channel, by its id and its name. */
    onwatch: (id: string, name: string) => void;
    /** Open the guide. */
    onguide: () => void;
    /** Put the guide away. */
    onunguide: () => void;
    /** The channel stopped for good, and why, in words a member reads. */
    onstop: (said: string) => void;
    /** Open again the channel that plays nowhere. */
    onretry: () => void;
    /** Leave the channel. */
    onclose: () => void;
    /** What stands in the way of live TV right now, where lemonfiber said so. Left out, nothing is said. */
    stalled?: Obstacle | undefined;
  }

  let {
    listed,
    guide,
    screen,
    now,
    onwatch,
    onguide,
    onunguide,
    onstop,
    onretry,
    onclose,
    stalled,
  }: Props = $props();

  $effect(() => {
    if (listed.length > 0) readied();
  });
</script>

<!--
  Live TV beside the shelf: the channels a member may watch, the guide to them
  once it is opened, and the channel being watched, over the page.

  Nothing is drawn where lemonfiber listed no channel for them: no empty list,
  and no way to the guide or to a channel. A channel already playing stays in
  sight until it is left, so it is never played or renewed unseen. What playing
  needs is loaded as soon as there is a channel to press.
-->
{#if listed.length > 0}
  <OnNow channels={listed} {onwatch} {onguide} {stalled} />
  {#if guide !== undefined}
    <Guide
      {guide}
      {now}
      {stalled}
      onwatch={(id: string, name: string) => {
        onunguide();
        onwatch(id, name);
      }}
      onclose={onunguide}
    />
  {/if}
{/if}
{#if screen !== undefined}
  <Player {screen} {onstop} {onretry} {onclose} />
{/if}
