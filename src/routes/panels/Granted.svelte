<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import { isGrantDecidable } from "../../lib/decided";
  import { waits, type Granted } from "../../lib/credentials";
  import type { Revoker } from "../../lib/revoking";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** The grant drawn. */
    grant: Granted;
    /** What is said of it, line by line. */
    lines: readonly string[];
    /** What ending it asks for, where this page may act. */
    revoker: Revoker | undefined;
  }

  let { grant, lines, revoker }: Props = $props();
</script>

<!--
  One grant of a credential to a plugin, line by line, and where acting is
  given the control that reads what ending it would do; or one a plugin waits
  for, with why its service is not handed it where it is the operator's own,
  and the control that reads what granting it would do, nothing given yet.
  Whose it is and how it stands decide what either control does, so where one of
  them is a word this page does not have, neither is offered and it says so.
-->
<li>
  <span class="told">
    {#each lines as line, at (at)}
      <span class="line"><Said text={line} /></span>
    {/each}
  </span>
  {#if revoker !== undefined && !isGrantDecidable(grant)}
    <span class="line"><Said text={m.act_unrecognised()} /></span>
  {:else if revoker !== undefined && waits(grant)}
    {const acting = $derived(revoker)}
    <Action
      acts="credentials-grant"
      label={m.action_grant_give({
        plugin: grant.plugin,
        credential: grant.credential,
      })}
      off={acting.busy}
      onclick={() => {
        acting.onask({
          doing: "credentials-grant",
          plugin: grant.plugin,
          credential: grant.credential,
        });
      }}
    />
  {:else if revoker !== undefined}
    {const acting = $derived(revoker)}
    <Action
      acts="credentials-revoke"
      label={m.action_grant_revoke({
        plugin: grant.plugin,
        credential: grant.credential,
      })}
      off={acting.busy}
      onclick={() => {
        acting.onask({
          doing: "credentials-revoke",
          plugin: grant.plugin,
          credential: grant.credential,
        });
      }}
    />
  {/if}
</li>

<style>
  li {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
    align-items: center;
    justify-content: space-between;
    font-size: var(--text-prose);
    color: var(--muted);
  }

  .told {
    display: grid;
    gap: var(--sp-1);
  }
</style>
