<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Switch from "../../components/Switch.svelte";
  import { approvalsOf, type Part } from "../../lib/offline";
  import { isTakingDecidable } from "../../lib/decided";
  import { takingLines } from "../../lib/plugged";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { listed } from "../../lib/listed";

  interface Props {
    /** Every part of this build on offer. */
    parts: readonly Part[];
    /** Every running service installing them stops and starts again. */
    restarts?: readonly string[];
    /** Every approval given so far, as the parts write it. */
    approved: readonly string[];
    /** Turn one approval on, or off where it is on. */
    onflip: (approval: string) => void;
  }

  let { parts, restarts = [], approved, onflip }: Props = $props();

  const asked = $derived(approvalsOf(parts));
</script>

<!--
  Each part of this build a start, a switch or an update offers to install,
  with every privileged shape a service of it would take: what the shape gives,
  and a switch of its own that approves it, off until turned on. Agreeing to
  the offer is never agreeing to a shape. A shape this page has no word for gets
  no switch, so the offer stays without its yes. An approval a part lists that no
  shape names has a switch of its own too. Under them, which running services
  installing them stops and starts again, where any is, and how many of the
  approvals asked for are given.
-->
<div class="parts">
  <h4>{m.offline_heading()}</h4>
  <ul class="lines">
    {#each rowsOf(parts, (part) => part.plugin) as { key, row: part } (key)}
      <li>
        <p class="prose"><Said text={part.line} /></p>
        {#if part.more.length > 0}
          <ul class="lines">
            {#each part.more as line, at (at)}
              <li><Said text={line} /></li>
            {/each}
          </ul>
        {/if}
        {#if part.taking.length > 0 || part.besides.length > 0}
          <ul class="pairs">
            {#each rowsOf(part.taking, (taking) => taking.approval) as { key, row: taking } (key)}
              <li>
                <ul class="lines">
                  {#each takingLines(taking) as line, place (place)}
                    <li><Said text={line} /></li>
                  {/each}
                </ul>
                {#if isTakingDecidable(taking)}
                  <Switch
                    on={approved.includes(taking.approval)}
                    label={m.plug_approve({ approval: taking.approval })}
                    onclick={() => {
                      onflip(taking.approval);
                    }}
                  />
                {:else}
                  <p class="prose"><Said text={m.act_unrecognised()} /></p>
                {/if}
              </li>
            {/each}
            {#each rowsOf(part.besides, (approval) => approval) as { key, row: approval } (key)}
              <li>
                <p class="prose">
                  <Said text={m.plug_approval({ approval })} />
                </p>
                <Switch
                  on={approved.includes(approval)}
                  label={m.plug_approve({ approval })}
                  onclick={() => {
                    onflip(approval);
                  }}
                />
              </li>
            {/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ul>
  {#if restarts.length > 0}
    <p class="prose">
      <Said text={m.act_restarts({ services: listed(restarts) })} />
    </p>
  {/if}
  {#if asked.length > 0}
    <p class="prose">
      {m.offline_given({
        given: asked.filter((one) => approved.includes(one)).length,
        asked: asked.length,
      })}
    </p>
  {/if}
</div>

<style>
  .parts {
    display: grid;
    gap: var(--sp-2);
  }

  h4 {
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
  }

  .lines,
  .pairs {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .pairs > li {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-3);
    align-items: start;
    justify-content: space-between;
  }

  .lines li,
  .prose {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }
</style>
