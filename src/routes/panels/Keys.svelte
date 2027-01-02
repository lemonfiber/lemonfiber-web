<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Code from "../../components/Code.svelte";
  import Field from "../../components/Field.svelte";
  import Panel from "../../components/Panel.svelte";
  import Revocation from "./Revocation.svelte";
  import Segmented from "../../components/Segmented.svelte";
  import Skeleton from "../../components/Skeleton.svelte";
  import Value from "../../components/Value.svelte";
  import { onDestroy } from "svelte";
  import type { Mint } from "@lemonfiber/sdk-ts";
  import type { Freshness } from "../../lib/freshness";
  import {
    claimedLines,
    everyHanding,
    everyPurpose,
    everyScope,
    handingChosen,
    keyLines,
    mintedLines,
    purposeChosen,
    scopeChosen,
    wordOfPurpose,
    type Handing,
    type Purpose,
    type ScopeChoice,
  } from "../../lib/keys";
  import { provable } from "../../lib/phones";
  import type { Keyer } from "../keying.svelte";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { refusedBy } from "../../lib/refused";

  interface Props {
    /** What keeping keys asks for, and what came of it. */
    keyer: Keyer;
    /** When this panel's source last answered. */
    freshness: Freshness;
  }

  let { keyer, freshness }: Props = $props();

  /** The proof that is the password rather than a browser key. */
  const PASSWORD = "";

  const mintId = $props.id();
  const madeId = `${mintId}-made`;
  const claimId = `${mintId}-claim`;

  let name = $state("");
  let scope = $state<ScopeChoice>("read");
  let account = $state("");
  let purpose = $state<Purpose>("home-assistant");
  let handing = $state<Handing>("shown");
  let password = $state("");

  /** What proves it is the operator: the password, or a browser key by its name. */
  let proving = $state<string>(PASSWORD);

  /** The key about to be revoked, asked about before it is. */
  let revoking = $state<string | undefined>(undefined);

  const previewed = $derived(
    keyer.previewed?.doing === "key-revoke" ? keyer.previewed : undefined,
  );
  const asking = $derived(revoking ?? previewed?.name);

  const listing = $derived(
    keyer.listing?.ok === true ? keyer.listing.value : undefined,
  );
  const problem = $derived(
    keyer.listing?.ok === false ? refusedBy(keyer.listing.problem) : undefined,
  );

  /** The browser keys that can prove it is the operator, where this console may ask one. */
  const browsers = $derived(
    keyer.keyable
      ? provable(keyer.phones?.ok === true ? keyer.phones.value : undefined)
      : [],
  );
  const browser = $derived(browsers.find((one) => one.name === proving));

  /** The key as typed, or nothing while any part of it is missing. */
  const minted = $derived.by((): Mint | undefined => {
    const named = name.trim();
    const member = account.trim();
    if (named === "") return undefined;
    if (scope !== "member") return { name: named, scope, purpose };
    if (member === "") return undefined;
    return { name: named, scope: `member:${member}`, purpose };
  });

  /** The mint as typed, with what proves it, or nothing while any part of it is missing. */
  const typed = $derived(
    minted === undefined || (browser === undefined && password === "")
      ? undefined
      : minted,
  );

  /** Mint the key typed, as it is to be handed over, letting go of the password at once. */
  function mint(asked: Mint): void {
    const claim = handing === "claim";
    if (browser === undefined) {
      keyer.onask({
        doing: claim ? "key-claim" : "key-mint",
        minting: { ...asked, password },
      });
    } else {
      keyer.onask({
        doing: "device-key-challenge",
        mint: asked,
        claim,
        key: browser,
      });
    }
    password = "";
    name = "";
  }

  onDestroy(() => {
    keyer.onclose();
  });
</script>

<!--
  The integration keys, and keeping them. Each key is listed without its secret,
  and an active one can be revoked once the operator says so, with a preview of
  the revocation offered beside the yes, which the yes does not wait for.
  Minting asks for the operator's password every time; it goes in that one
  request and the field is emptied as it is sent. The key just minted is shown
  once, with its pin and address, and closing it, leaving the panel, or
  reloading, drops its secret. A key minted as a claim is shown as its link
  instead, with when the link lapses and no secret, and dropped the same way.
  Either is drawn as a code beside its text too, from exactly what lemonfiber
  gave and in the page itself, so nothing is fetched to draw it.
-->
<Panel title={m.panel_keys()} {freshness} flush>
  <div class="scope">
    <p><Said text={m.keys_prose()} /></p>
    {#if listing === undefined && problem !== undefined}
      <Value state="unknown" absent={problem} />
    {:else if listing === undefined}
      <Skeleton width="18rem" label={m.waiting_answer()} />
    {:else if listing.keys.length === 0}
      <p><Said text={m.keys_none()} /></p>
    {/if}
    {#if listing !== undefined}
      <p>{listing.purposes}</p>
    {/if}
    {#if keyer.listing !== undefined}
      <div class="acts">
        <Action
          label={m.action_keys_list()}
          off={keyer.busy}
          onclick={() => {
            keyer.onask({ doing: "key-list" });
          }}
        />
      </div>
    {/if}
  </div>

  {#if keyer.minted !== undefined}
    <section class="made" aria-labelledby={madeId}>
      <h3 id={madeId}>{m.keys_made_title({ name: keyer.minted.name })}</h3>
      <p><Said text={m.keys_made_prose()} /></p>
      <p class="secret">
        <Value state="known" figure={keyer.minted.secret} />
      </p>
      <Code
        text={keyer.minted.secret}
        label={m.keys_code_said({ name: keyer.minted.name })}
      />
      <ul class="lines">
        {#each mintedLines(keyer.minted) as line, at (at)}
          <li><Said text={line} /></li>
        {/each}
      </ul>
      <div class="acts">
        <Action label={m.action_keys_close()} onclick={keyer.onclose} />
      </div>
    </section>
  {/if}

  {#if keyer.claimed !== undefined}
    <section class="made" aria-labelledby={claimId}>
      <h3 id={claimId}>{m.keys_claim_title({ name: keyer.claimed.name })}</h3>
      <p><Said text={m.keys_claim_prose()} /></p>
      <p class="secret">
        <Value state="known" figure={keyer.claimed.link} />
      </p>
      <Code
        text={keyer.claimed.link}
        label={m.keys_claim_code_said({ name: keyer.claimed.name })}
      />
      <ul class="lines">
        {#each claimedLines(keyer.claimed) as line, at (at)}
          <li><Said text={line} /></li>
        {/each}
      </ul>
      <div class="acts">
        <Action label={m.action_keys_close_claim()} onclick={keyer.onclose} />
      </div>
    </section>
  {/if}

  {#if listing !== undefined && listing.keys.length > 0}
    <ul class="entries" aria-label={m.keys_said()}>
      {#each rowsOf(listing.keys, (key) => key.name) as { key: at, row: key } (at)}
        <li>
          <h3>{key.name}</h3>
          <ul class="lines">
            {#each keyLines(key) as line, at (at)}
              <li><Said text={line} /></li>
            {/each}
          </ul>
          {#if key.state === "active" && asking !== key.name}
            <div class="acts">
              <Action
                revokes="key-revoke"
                label={m.action_keys_revoke({ name: key.name })}
                off={keyer.busy}
                onclick={() => {
                  revoking = key.name;
                  keyer.onleave();
                }}
              />
            </div>
          {/if}
          {#if asking === key.name}
            <Revocation
              prose={m.keys_revoke_prose({ name: key.name })}
              yes={m.action_keys_revoke_yes({ name: key.name })}
              preview={m.action_keys_revoke_preview({ name: key.name })}
              revokes="key-revoke"
              previewed={previewed?.name === key.name ? previewed : undefined}
              busy={keyer.busy}
              onyes={() => {
                keyer.onask({ doing: "key-revoke", name: key.name });
                revoking = undefined;
              }}
              onpreview={() => {
                keyer.onask({
                  doing: "key-revoke",
                  name: key.name,
                  dryRun: true,
                });
                revoking = key.name;
              }}
              onleave={() => {
                revoking = undefined;
                keyer.onleave();
              }}
            />
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  <section class="mint" aria-labelledby={mintId}>
    <h3 id={mintId}>{m.keys_mint_title()}</h3>
    <Field
      label={m.keys_name()}
      value={name}
      oninput={(value: string) => {
        name = value;
      }}
    />
    <Segmented
      label={m.keys_scope_said()}
      options={everyScope.map((one) => ({
        value: one,
        label:
          one === "read"
            ? m.keys_scope_read()
            : one === "act"
              ? m.keys_scope_act()
              : m.keys_scope_member(),
      }))}
      selected={scope}
      onselect={(value: string) => {
        scope = scopeChosen(value, scope);
      }}
    />
    {#if scope !== "member"}
      <p class="prose"><Said text={m.keys_reads_logs()} /></p>
    {/if}
    {#if scope === "member"}
      <Field
        label={m.keys_account()}
        value={account}
        oninput={(value: string) => {
          account = value;
        }}
      />
    {/if}
    <Segmented
      label={m.keys_purpose_said()}
      options={everyPurpose.map((one) => ({
        value: one,
        label: wordOfPurpose(one),
      }))}
      selected={purpose}
      onselect={(value: string) => {
        purpose = purposeChosen(value, purpose);
      }}
    />
    <Segmented
      label={m.keys_hand_said()}
      options={everyHanding.map((one) => ({
        value: one,
        label: one === "shown" ? m.keys_hand_shown() : m.keys_hand_claim(),
      }))}
      selected={handing}
      onselect={(value: string) => {
        handing = handingChosen(value, handing);
      }}
    />
    {#if browsers.length > 0}
      <Segmented
        label={m.keys_prove_said()}
        options={[
          { value: PASSWORD, label: m.keys_prove_password() },
          ...browsers.map((one) => ({
            value: one.name,
            label: m.keys_prove_browser({ name: one.name }),
          })),
        ]}
        selected={browser === undefined ? PASSWORD : browser.name}
        onselect={(value: string) => {
          proving = value;
          password = "";
        }}
      />
    {/if}
    {#if browser === undefined}
      <Field
        label={m.keys_password()}
        value={password}
        purpose="secret"
        oninput={(value: string) => {
          password = value;
        }}
      />
    {/if}
    <div class="acts">
      {#if typed === undefined}
        <Action label={m.action_keys_mint()} weight="firm" off />
      {/if}
      {#if typed !== undefined}
        {const minting = $derived(typed)}
        <Action
          label={m.action_keys_mint()}
          weight="firm"
          off={keyer.busy}
          onclick={() => {
            mint(minting);
          }}
        />
      {/if}
    </div>
    <div role="status" aria-label={m.keys_asked()}>
      {#if keyer.said !== undefined}
        <Value state="unknown" absent={keyer.said} />
      {/if}
    </div>
  </section>
</Panel>

<style>
  .scope {
    display: grid;
    gap: var(--sp-2);
    padding: var(--sp-4) var(--panel-pad) var(--sp-3);
  }

  p {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  .entries {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .entries > li,
  .made,
  .mint {
    display: grid;
    gap: var(--sp-2);
    justify-items: start;
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
  }

  .lines {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .lines li {
    font-size: var(--text-prose);
    color: var(--muted);
  }

  .secret {
    color: var(--ink);
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }
</style>
