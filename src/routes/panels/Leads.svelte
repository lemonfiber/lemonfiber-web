<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Said from "../../components/Said.svelte";
  import { rowsOf } from "../../lib/rows";
  import type { Lead } from "../../lib/leads";
  import * as m from "../../paraglide/messages.js";
  import { chooserHere } from "../choosers";

  interface Props {
    /** Every capability with a choice to make. */
    leads: readonly Lead[];
    /** Whether the plugin is installed, so its services can be chosen. */
    installed: boolean;
  }

  let { leads, installed }: Props = $props();

  const titleId = $props.id();
  const holding = chooserHere();
  const chooser = $derived(holding());
</script>

<!--
  What an install or an update changes about which service fills what, each
  capability with where its choice is made. Before the plugin is installed
  lemonfiber cannot choose its service, so the reading leads to where the choice
  stands; once it is installed, each service that can be chosen is offered, and
  what the choice would come to is read there first.
-->
{#if leads.length > 0}
  <section class="leads" aria-labelledby={titleId}>
    <h4 id={titleId}>{m.leads_title()}</h4>
    {#each rowsOf(leads, (one) => one.capability) as { key, row: one } (key)}
      {#each one.lines as line, at (at)}
        <p><Said text={line} /></p>
      {/each}
      {#if chooser !== undefined}
        {const { filler, land } = $derived(chooser)}
        <div class="acts">
          {#if installed}
            {#each rowsOf(one.candidates, (candidate) => candidate.service) as { key: named, row: candidate } (named)}
              <Action
                acts="wiring-fill"
                label={m.action_lead_choose({ called: candidate.called })}
                off={filler.busy}
                onclick={() => {
                  filler.onask({
                    doing: "wiring-fill",
                    capability: one.capability,
                    service: candidate.service,
                    reason: undefined,
                  });
                  land();
                }}
              />
            {/each}
          {:else}
            <Action
              label={m.action_lead_see({ capability: one.capability })}
              onclick={land}
            />
          {/if}
        </div>
      {/if}
    {/each}
  </section>
{/if}

<style>
  .leads {
    display: grid;
    gap: var(--sp-2);
    max-width: 76ch;
    margin: var(--sp-3) 0 0;
    font-size: var(--text-prose);
    overflow-wrap: anywhere;
  }

  h4 {
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
    color: var(--ink);
  }

  p {
    margin: 0;
    color: var(--muted);
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }
</style>
