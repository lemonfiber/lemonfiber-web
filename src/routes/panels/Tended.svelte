<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Field from "../../components/Field.svelte";
  import GetsIn from "./GetsIn.svelte";
  import Renewing from "./Renewing.svelte";
  import Limiting from "./Limiting.svelte";
  import Watchable from "./Watchable.svelte";
  import Handing from "./Handing.svelte";
  import type { Shelving } from "../shelving";
  import { A_SECOND } from "../../lib/instant";
  import { getsIn } from "../../lib/wayin";
  import { nameOfRequest } from "../../lib/standing";
  import {
    standingHandoff,
    type Limits,
    type Renewal,
    type Tender,
  } from "../../lib/tending";
  import type { Member } from "../../lib/wire";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";

  interface Props {
    /** The person acted on. */
    member: Member;
    /** What can be asked about them. */
    tender: Tender;
    /**
     * How what they can watch is asked. Left out where nothing answers it,
     * which offers no shelf.
     */
    shelving?: Shelving | undefined;
  }

  let { member, tender, shelving }: Props = $props();

  /** Their limits, as what is open for them. */
  const LIMITS = Symbol("limits");

  /** A new way in for them, as what is open for them. */
  const RENEWAL = Symbol("renewal");

  /** What is open for them: their limits, a new way in, or one request being turned down. */
  let open = $state<typeof LIMITS | typeof RENEWAL | string | undefined>(
    undefined,
  );

  /** Why a request is being turned down, as typed. */
  let reason = $state("");

  const silent = $derived(tender.busy);
  const handoff = $derived(standingHandoff(tender.work, member.name));

  const way = $derived(getsIn(member, Date.now() / A_SECOND));

  /** Hand this person a device, or ask how far their sign-in has got. */
  function handOver(): void {
    tender.onask({ doing: "household-handoff", name: member.name });
  }
  const waiting = $derived(
    member.requests.filter(
      (request) => request.state === "waiting-for-approval",
    ),
  );
</script>

<!--
  How one person gets in, and what can be done for them: let each request waiting on the operator
  through, or turn it down with a reason; give them a new way in; say
  what they may ask for; hand them a device, with a code for each app and the
  steps to sign in; read what taking them out would cost; and see what they
  can watch.

  Every control names the request or the person it is about, because a reader
  listing the controls on a screen is given the names and nothing around them.
  What each came to is recorded in the household panel above.
-->
{#snippet renewing()}
  <Action
    acts="reissue"
    label={m.action_reissue({ name: member.name })}
    off={silent}
    onclick={() => {
      open = RENEWAL;
    }}
  />
{/snippet}
<div class="tended">
  <GetsIn
    name={member.name}
    {way}
    renewing={way.renews ? renewing : undefined}
  />

  {#if waiting.length > 0}
    <ul class="waiting" aria-label={m.tended_waiting({ name: member.name })}>
      {#each rowsOf(waiting, (request) => request.id) as { key, row: request } (key)}
        {const title = $derived(nameOfRequest(request))}
        <li>
          <div class="acts">
            <Action
              acts="household-approve"
              label={m.action_approve({ title })}
              off={silent}
              onclick={() => {
                tender.onask({
                  doing: "household-approve",
                  request: request.id,
                  title,
                });
              }}
            />
            <Action
              acts="household-decline"
              label={m.action_decline_open({ title })}
              off={silent}
              onclick={() => {
                open = request.id;
                reason = "";
              }}
            />
          </div>
          {#if open === request.id}
            <div class="form">
              <Field
                label={m.decline_reason({ title })}
                value={reason}
                oninput={(value: string) => {
                  reason = value;
                }}
              />
              <div class="acts">
                <Action
                  acts="household-decline"
                  label={m.action_decline_yes()}
                  weight="firm"
                  off={silent || reason.trim() === ""}
                  onclick={() => {
                    tender.onask({
                      doing: "household-decline",
                      request: request.id,
                      title,
                      reason: reason.trim(),
                    });
                    open = undefined;
                  }}
                />
                <Action
                  label={m.action_leave_as_is()}
                  onclick={() => {
                    open = undefined;
                  }}
                />
              </div>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  <div
    class="acts"
    role="group"
    aria-label={m.tended_controls({ name: member.name })}
  >
    {#if !way.renews}
      {@render renewing()}
    {/if}
    <Action
      acts="household-allow"
      label={m.action_limits_member({ name: member.name })}
      off={silent}
      onclick={() => {
        open = LIMITS;
      }}
    />
    <Action
      acts="household-handoff"
      label={m.action_handoff({ name: member.name })}
      off={silent}
      onclick={handOver}
    />
    <Action
      acts="remove"
      label={m.action_remove_member({ name: member.name })}
      off={silent}
      onclick={() => {
        tender.onask({ doing: "remove", name: member.name });
      }}
    />
  </div>

  {#if open === RENEWAL}
    <Renewing
      name={member.name}
      {silent}
      onrenew={(renewal: Renewal) => {
        tender.onask({ doing: "reissue", ...renewal });
        open = undefined;
      }}
      onleave={() => {
        open = undefined;
      }}
    />
  {/if}

  {#if handoff !== undefined}
    <Handing {handoff} {silent} onagain={handOver} />
  {/if}

  {#if open === LIMITS}
    <div class="form">
      <Limiting
        name={member.name}
        policy={member.asking?.policy}
        busy={tender.busy}
        onkeep={(limits: Limits) => {
          tender.onask({ doing: "household-allow", limits });
          open = undefined;
        }}
        onleave={() => {
          open = undefined;
        }}
      />
    </div>
  {/if}
  {#if shelving !== undefined}
    <Watchable name={member.name} {shelving} />
  {/if}
</div>

<style>
  .tended {
    display: grid;
    gap: var(--sp-3);
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
  }

  .waiting {
    display: grid;
    gap: var(--sp-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .form {
    display: grid;
    gap: var(--sp-3);
    margin: var(--sp-2) 0 0;
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }
</style>
