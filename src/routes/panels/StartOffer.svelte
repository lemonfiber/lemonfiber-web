<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import OfflineParts from "./OfflineParts.svelte";
  import { everyGiven, flipped, type Unanswered } from "../../lib/offline";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** The start waiting for a yes to its installs. */
    unanswered: Unanswered;
    /** Whether a request is in flight, which silences the yes. */
    busy: boolean;
    /** The yes, with every approval given. */
    onstart: (unanswered: Unanswered, approved: readonly string[]) => void;
    /** The no, which puts the record away. */
    onleave: () => void;
  }

  let { unanswered, busy, onstart, onleave }: Props = $props();

  /** Every approval given so far. */
  let approved = $state<readonly string[]>([]);
</script>

<!--
  A start that wrote and started nothing for want of a yes to the parts of this
  build it installs: each part, every privileged shape it would take with a
  switch of its own, and the yes, which waits until every one is approved.
-->
{#snippet installing()}
  <OfflineParts
    parts={unanswered.parts}
    {approved}
    onflip={(approval: string) => {
      approved = flipped(approved, approval);
    }}
  />
{/snippet}
{#snippet starting()}
  <Action
    label={m.action_install_start()}
    weight="firm"
    off={busy || !everyGiven(unanswered.parts, approved)}
    onclick={() => {
      onstart(unanswered, approved);
    }}
  />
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
