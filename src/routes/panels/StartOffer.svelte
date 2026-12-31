<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import Beyond from "./Beyond.svelte";
  import Loss from "./Loss.svelte";
  import Unfinished from "./Unfinished.svelte";
  import OfflineParts from "./OfflineParts.svelte";
  import { cutOff } from "../../lib/cutoff";
  import type { InFlightOf } from "../../lib/inflight";
  import { everyGiven, flipped, type Unanswered } from "../../lib/offline";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** The start waiting for a yes to its installs. */
    unanswered: Unanswered;
    /** What the stack said is still downloading in what the yes would stop. */
    inflight: InFlightOf;
    /** What the yes would take from the outside watcher, where it takes anything. */
    loss: string | undefined;
    /** What the yes would cost beyond the start itself, a line each. */
    beyond: readonly string[];
    /** Whether a request is in flight, which silences the yes. */
    busy: boolean;
    /** The yes, with every approval given. */
    onstart: (unanswered: Unanswered, approved: readonly string[]) => void;
    /** The no, which puts the record away. */
    onleave: () => void;
  }

  let { unanswered, inflight, loss, beyond, busy, onstart, onleave }: Props =
    $props();

  /** Every approval given so far. */
  let approved = $state<readonly string[]>([]);

  const told = $derived(cutOff(inflight, unanswered.restarts, "back"));
</script>

<!--
  A start that wrote and started nothing for want of a yes to the parts of this
  build it installs: each part, every privileged shape it would take with a
  switch of its own, what is still downloading in the services it stops and
  starts again, and the yes, which waits until every shape is approved.
-->
{#snippet installing()}
  <OfflineParts
    parts={unanswered.parts}
    restarts={unanswered.restarts}
    {approved}
    onflip={(approval: string) => {
      approved = flipped(approved, approval);
    }}
  />
  <Beyond lines={beyond} />
  <Loss text={loss} />
  <Unfinished {told} />
{/snippet}
{#snippet starting()}
  {#if told.ready}
    <Action
      label={m.action_install_start()}
      weight="firm"
      off={busy || !everyGiven(unanswered.parts, approved)}
      onclick={() => {
        onstart(unanswered, approved);
      }}
    />
  {/if}
  <Action label={m.action_leave_as_is()} onclick={onleave} />
{/snippet}
<Item
  state="stopped"
  eyebrow={m.offline_start_eyebrow()}
  title={m.offline_start_title()}
  prose={m.offline_start_prose()}
  more={installing}
  actions={starting}
/>
