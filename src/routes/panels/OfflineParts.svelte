<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Switch from "../../components/Switch.svelte";
  import { approvalsOf, type Part } from "../../lib/offline";
  import { takingLines } from "../../lib/plugged";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** Every part of this build on offer. */
    parts: readonly Part[];
    /** Every approval given so far, as the parts write it. */
    approved: readonly string[];
    /** Turn one approval on, or off where it is on. */
    onflip: (approval: string) => void;
  }

  let { parts, approved, onflip }: Props = $props();

  const asked = $derived(approvalsOf(parts));
</script>

<!--
  Each part of this build a start, a switch or an update offers to install,
  with every privileged shape a service of it would take: what the shape gives,
  and a switch of its own that approves it, off until turned on. Agreeing to
  the offer is never agreeing to a shape. An approval a part lists that no
  shape names has a switch of its own too. Under them, how many of the
  approvals asked for are given.
-->
<div class="parts">
  <h4>{m.offline_heading()}</h4>
  <ul class="lines">
    {#each parts as part (part.plugin)}
      <li>
        <p class="prose"><Said text={part.line} /></p>
        {#if part.taking.length > 0 || part.besides.length > 0}
          <ul class="pairs">
            {#each part.taking as taking (taking.approval)}
              <li>
                <ul class="lines">
                  {#each takingLines(taking) as line, place (place)}
                    <li><Said text={line} /></li>
                  {/each}
                </ul>
                <Switch
                  on={approved.includes(taking.approval)}
                  label={m.plug_approve({ approval: taking.approval })}
                  onclick={() => {
                    onflip(taking.approval);
                  }}
                />
              </li>
            {/each}
            {#each part.besides as approval (approval)}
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
