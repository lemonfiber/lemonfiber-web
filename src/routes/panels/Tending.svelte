<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Field from "../../components/Field.svelte";
  import Item from "../../components/Item.svelte";
  import Panel from "../../components/Panel.svelte";
  import Switch from "../../components/Switch.svelte";
  import Passing from "./Passing.svelte";
  import Limiting from "./Limiting.svelte";
  import { codesOf } from "../../lib/came";
  import { passedOn } from "../../lib/passing";
  import type { Freshness } from "../../lib/freshness";
  import {
    offerTyped,
    standingInvitation,
    standingRemoval,
    standingRenewal,
    termsTyped,
    type Limits,
    type Tender,
  } from "../../lib/tending";
  import type { Housed } from "../../lib/invited";
  import Code from "../../components/Code.svelte";
  import type { Policy } from "../../lib/wire";
  import { readingOf, titleOfDoing } from "../../lib/work";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { given } from "../../lib/readout";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** What the household panel can ask for, and what has come of asking. */
    tender: Tender;
    /** What happens to what the house asks for, where it could be read. */
    policy: Policy | null | undefined;
    /** Where people make their account, while nobody can be invited. */
    itself: Housed["signs_in_itself"];
    /** When this panel's source last answered. */
    freshness: Freshness;
  }

  let { tender, policy, itself, freshness }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();

  const offerId = $props.id();
  const departureId = `${offerId}-departure`;
  const renewalId = `${offerId}-renewal`;

  /** The region a row sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /** Which of the two forms is open, where one is. */
  let open = $state<"invite" | "limits" | undefined>(undefined);

  /** The name an account is offered under, as typed. */
  let name = $state("");

  /** The highest rating they may watch, as typed; empty is no limit. */
  let age = $state("");

  /** Whether what nothing has rated is held back from them. */
  let holdUnrated = $state(true);

  /** Whether a one-time code is asked for as well. */
  let withCode = $state(false);

  /** Put the reader where the row they were standing in was. */
  function landing(): void {
    asked.focus();
  }

  const terms = $derived(termsTyped(age, holdUnrated));
  const offer = $derived(offerTyped(name, terms, withCode));
  const standing = $derived(standingInvitation(tender.work));
  const departing = $derived(standingRemoval(tender.work));
  const renewing = $derived(standingRenewal(tender.work));
  const silent = $derived(tender.busy);
  const parted = $derived(
    renewing !== undefined ||
      standing !== undefined ||
      departing !== undefined ||
      tender.work.length > 0,
  );
</script>

<!--
  The operator's acts on the household as a whole, and everything that has come
  of acting on it, for the whole house and for each person in it.

  Offering somebody an account is read first: unconfirmed it makes nothing and
  answers with the invitation it would make, and the yes under that is the
  same offer, confirmed, on the terms that were read. An age limit is a number;
  where one is given, whether what nothing has rated is held back goes with it.

  Where the media server signs its own people in, nobody can be invited. What
  lemonfiber says of that stands in place of the offer, with the address people
  make their account at and its code.

  Saying what the house may ask for is made at once, and is answered with the
  household as it now stands.

  Taking somebody out is read first, from their own controls below: the
  reading removes nobody, its lines under its record say what would go, and
  the yes here carries the name that reading gave itself.

  Giving somebody a new way in after a lost device is read first too, from their
  own controls below: the reading changes nothing and says where they would be
  signed out, and the yes here is the same request, confirmed.

  What an invitation or a new way in gives to pass on stands under its record,
  each link and address with the code that carries it. The address a hand-off
  points at is drawn as a code under the line that carries its text.
-->
<Panel title={m.panel_tending()} {freshness} flush>
  <div class="scope">
    <p><Said text={m.tending_prose()} /></p>
    {#if given(itself)}
      <p><span class="word">{itself.said}</span></p>
      {#if given(itself.address)}
        <p>
          <a class="open" href={itself.address}>{m.tending_itself_open()}</a>
        </p>
        <div class="code">
          <Code text={itself.address} label={m.tending_itself_code()} />
        </div>
      {/if}
    {/if}
  </div>

  <div class="controls" role="group" aria-label={m.tending_controls()}>
    {#if !given(itself)}
      <Action
        acts="invite"
        label={m.action_invite_open()}
        off={silent}
        onclick={() => {
          open = "invite";
        }}
      />
    {/if}
    <Action
      acts="household-allow"
      label={m.action_limits_house()}
      off={silent}
      onclick={() => {
        open = "limits";
      }}
    />
  </div>

  {#if open === "invite"}
    <div class="form">
      <Field
        label={m.invite_name()}
        value={name}
        purpose="who"
        oninput={(value: string) => {
          name = value;
        }}
      />
      <Field
        label={m.invite_age()}
        value={age}
        figure
        hint={terms === undefined ? m.invite_age_unread() : m.invite_age_hint()}
        oninput={(value: string) => {
          age = value;
        }}
      />
      {#if terms?.ageLimit !== undefined}
        <div class="choice">
          <p class="prose"><Said text={m.invite_unrated()} /></p>
          <Switch
            on={holdUnrated}
            label={m.invite_unrated()}
            onclick={() => {
              holdUnrated = !holdUnrated;
            }}
          />
        </div>
      {/if}
      <div class="choice">
        <p class="prose"><Said text={m.with_code_prose()} /></p>
        <Switch
          on={withCode}
          label={m.with_code()}
          onclick={() => {
            withCode = !withCode;
          }}
        />
      </div>
      <div class="acts">
        {#if offer === undefined}
          <Action
            acts="invite"
            label={m.action_invite_read()}
            weight="firm"
            off
          />
        {:else}
          <Action
            acts="invite"
            label={m.action_invite_read()}
            weight="firm"
            off={silent}
            onclick={() => {
              tender.onask(offer);
              open = undefined;
              landing();
            }}
          />
        {/if}
        <Action
          label={m.action_leave_as_is()}
          onclick={() => {
            open = undefined;
          }}
        />
      </div>
    </div>
  {:else if open === "limits"}
    <div class="form">
      <Limiting
        name={undefined}
        {policy}
        busy={tender.busy}
        onkeep={(limits: Limits) => {
          tender.onask({ doing: "household-allow", limits });
          open = undefined;
          landing();
        }}
        onleave={() => {
          open = undefined;
        }}
      />
    </div>
  {/if}

  <div
    class={["asked", { parted }]}
    role="status"
    aria-label={m.tending_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#if renewing !== undefined}
      {const reading = $derived(renewing)}
      <section class="offer" aria-labelledby={renewalId}>
        <h3 id={renewalId}>{m.renewal_title({ name: reading.name })}</h3>
        <p class="prose"><Said text={m.renewal_prose()} /></p>
        <div class="acts">
          <Action
            acts="reissue"
            label={m.action_renew_yes()}
            weight="firm"
            off={tender.busy}
            onclick={() => {
              tender.onask({
                doing: "reissue",
                name: reading.name,
                withCode: reading.withCode,
                lost: reading.lost,
                confirm: true,
              });
              landing();
            }}
          />
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              tender.ondrop(reading.id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#if standing !== undefined}
      <section class="offer" aria-labelledby={offerId}>
        <h3 id={offerId}>{m.invite_offer_title({ name: standing.name })}</h3>
        <p class="prose"><Said text={m.invite_offer_prose()} /></p>
        <div class="acts">
          <Action
            acts="invite"
            label={m.action_invite_yes({ name: standing.name })}
            weight="firm"
            off={tender.busy}
            onclick={() => {
              tender.onask({
                doing: "invite",
                name: standing.name,
                terms: standing.terms,
                withCode: standing.withCode,
                confirm: true,
              });
              landing();
            }}
          />
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              tender.ondrop(standing.id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#if departing !== undefined}
      {const reading = $derived(departing)}
      <section class="offer" aria-labelledby={departureId}>
        <h3 id={departureId}>{m.departure_title({ name: reading.name })}</h3>
        <p class="prose">
          <Said text={m.departure_prose({ offer: reading.offer })} />
        </p>
        <div class="acts">
          <Action
            acts="remove"
            label={m.action_remove_member_yes({ offer: reading.offer })}
            weight="firm"
            off={tender.busy}
            onclick={() => {
              tender.onask({
                doing: "remove",
                name: reading.name,
                offer: reading.offer,
              });
              landing();
            }}
          />
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              tender.ondrop(reading.id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#each rowsOf(tender.work, (one) => one.id) as { key, row: one } (key)}
      {const said = $derived(readingOf(one))}
      {#snippet dropping()}
        <Action
          label={m.action_hide_record()}
          onclick={() => {
            tender.ondrop(one.id);
            landing();
          }}
        />
      {/snippet}
      {#snippet passing()}
        {#if one.at === "done" && one.came.kind === "invitation"}
          <Passing passed={passedOn(one.came.report)} />
        {/if}
      {/snippet}
      <Item
        state={said.state}
        eyebrow={said.eyebrow}
        title={titleOfDoing(one.doing, one.scoped)}
        prose={said.prose}
        lines={besideOf(one, telling)}
        codes={one.at === "done" ? codesOf(one.came) : undefined}
        more={passing}
        actions={dropping}
      />
    {/each}
  </div>
</Panel>

<style>
  .open {
    color: var(--text);
    font-weight: 600;
    text-decoration: underline;
  }

  .code {
    width: 9rem;
  }

  .scope {
    padding: var(--sp-4) var(--panel-pad) 0;
  }

  .scope p,
  .prose {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
    padding: var(--sp-3) var(--panel-pad);
  }

  .form {
    display: grid;
    gap: var(--sp-3);
    padding: 0 var(--panel-pad) var(--sp-3);
  }

  .choice {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--sp-4);
    align-items: center;
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }

  /* The rule appears only when there is something under it, so a panel nobody
     has asked anything of ends at its own border rather than at a spare line. */
  .parted {
    border-top: 1px solid var(--line);
  }

  /* Focus is put here after a row is taken away, and it is not a place the tab
     order stops at, so the ring would mark somewhere nobody steered to. */
  .asked:focus {
    outline: none;
  }

  .offer {
    display: grid;
    gap: var(--sp-3);
    padding: var(--sp-4) var(--panel-pad);
    border-bottom: 1px solid var(--line);
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
  }
</style>
