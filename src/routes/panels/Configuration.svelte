<script lang="ts">
  import ShowAll from "../../components/ShowAll.svelte";
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Field from "../../components/Field.svelte";
  import Item from "../../components/Item.svelte";
  import Panel from "../../components/Panel.svelte";
  import Skeleton from "../../components/Skeleton.svelte";
  import Unfinished from "./Unfinished.svelte";
  import Value from "../../components/Value.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import {
    coversLine,
    decisionLines,
    originWords,
    type Configured,
    type Setting,
  } from "../../lib/configured";
  import { standingChange, type Configurer } from "../../lib/configuring";
  import type { Freshness } from "../../lib/freshness";
  import { saidOfKey, type Values } from "../../lib/values";
  import { interruptedBy, wholeStack } from "../../lib/inflight";
  import { shortened } from "../../lib/machine";
  import { readingOf, titleOfDoing } from "../../lib/work";
  import { Shortening } from "../../lib/shortening.svelte";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { refusedBy } from "../../lib/refused";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** Every setting, or why they could not be read. */
    settings: Reading<Configured> | undefined;
    /** What the settings read says each one is for, or why it could not be read. */
    values?: Reading<Values> | undefined;
    /** When this panel's source last answered. */
    freshness: Freshness;
    /**
     * What can be asked about the settings. Left out where nothing answers
     * it, which draws the settings alone.
     */
    configurer?: Configurer | undefined;
  }

  let { settings, values, freshness, configurer }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();

  const reviewId = $props.id();

  /** The region a row sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /** The setting being given a new value, where one is. */
  let editing = $state<Setting | undefined>(undefined);

  /** The value typed for it. */
  let typed = $state("");

  /** Put the reader where the row they were standing in was. */
  function landing(): void {
    asked.focus();
  }

  /** Start giving a setting a new value, from the one in force. */
  function edit(setting: Setting): void {
    editing = setting;
    typed = setting.secret ? "" : setting.value;
  }

  const configured = $derived(
    settings?.ok === true ? settings.value : undefined,
  );
  const problem = $derived(
    settings?.ok === false ? refusedBy(settings.problem) : undefined,
  );
  const work = $derived(configurer?.work ?? []);
  const standing = $derived(standingChange(work));
  const silent = $derived(configurer?.busy === true);
  const parted = $derived(standing !== undefined || work.length > 0);

  /** Whether the list is shown whole. */
  const short = new Shortening();
</script>

<!--
  Every setting lemonfiber keeps, where each value came from, and changing one.
  Under them, each answer setup wrote without its value, with where it is
  changed, and each area the operator declared lemonfiber leaves alone.

  A setting is changed by giving it a value and asking. lemonfiber decides
  whether the change costs something: one that does not is made at once, and
  one that does comes back as a review — the value in force against the one
  proposed, and everything the change stops, keeps, asks for or interrupts —
  with nothing written. The yes under the review is the same change, confirmed.
  What is still downloading is named above the yes, with letting it finish
  first beside it.

  A value that is withheld is not put in the box. Changing a credential is
  typing a new one, and lemonfiber proves it before the old one goes.
-->
<Panel
  title={m.panel_config()}
  {freshness}
  reads="config"
  answer={settings}
  flush
>
  <div class="scope">
    <p><Said text={m.config_prose()} /></p>
  </div>

  {#if configured !== undefined}
    <ul class="settings" aria-label={m.config_settings()}>
      {#each rowsOf(short.of(configured.settings), (setting) => setting.key) as { key, row: setting } (key)}
        {const description = $derived(
          saidOfKey(
            values?.ok === true ? values.value : undefined,
            setting.key,
          ),
        )}
        <li class="setting">
          <div class="row">
            <div class="words">
              <p class="key">{setting.key}</p>
              {#if description !== undefined}
                <p class="prose">{description}</p>
              {/if}
              <p class="prose">{setting.value}</p>
              <p class="note">{originWords(setting.origin)}</p>
            </div>
            {#if configurer !== undefined}
              <Action
                acts="config-set"
                label={m.action_config_edit({ key: setting.key })}
                off={silent}
                onclick={() => {
                  edit(setting);
                }}
              />
            {/if}
          </div>
          {#if configurer !== undefined && editing?.key === setting.key}
            {const changing = $derived(editing)}
            <div class="editor">
              <Field
                label={m.config_new_value({ key: changing.key })}
                value={typed}
                purpose={changing.secret ? "secret" : undefined}
                oninput={(value: string) => {
                  typed = value;
                }}
              />
              <div class="acts">
                <Action
                  acts="config-set"
                  label={m.action_config_change()}
                  weight="firm"
                  off={silent}
                  onclick={() => {
                    configurer.onask({
                      doing: "config-set",
                      key: changing.key,
                      value: typed,
                    });
                    editing = undefined;
                    landing();
                  }}
                />
                <Action
                  label={m.action_leave_as_is()}
                  onclick={() => {
                    editing = undefined;
                  }}
                />
              </div>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
    <ShowAll items={configured.settings} shortening={short} />
    {#if configured.decisions.length > 0}
      <section class="part" aria-labelledby={`${reviewId}-decisions`}>
        <h3 id={`${reviewId}-decisions`}>{m.decision_heading()}</h3>
        <p class="prose"><Said text={m.decision_prose()} /></p>
        <ul class="settings">
          {#each rowsOf(configured.decisions, (decision) => decision.key) as { key, row: decision } (key)}
            <li class="setting">
              <p class="key">{decision.key}</p>
              {#each decisionLines(decision, m.values_title()) as line, at (at)}
                <p class="note">{line}</p>
              {/each}
            </li>
          {/each}
        </ul>
      </section>
    {/if}
    {#if configured.unmanaged.length > 0}
      <section class="part" aria-labelledby={`${reviewId}-unmanaged`}>
        <h3 id={`${reviewId}-unmanaged`}>{m.unmanaged_heading()}</h3>
        <p class="prose"><Said text={m.unmanaged_prose()} /></p>
        <ul class="settings">
          {#each configured.unmanaged as area, at (at)}
            <li class="setting">
              <p class="key">
                {shortened({ text: area.area, cut: area.area_cut })}
              </p>
              <p class="prose">
                {shortened({ text: area.why, cut: area.why_cut })}
              </p>
              <p class="note">{coversLine(area)}</p>
            </li>
          {/each}
        </ul>
        {#if configured.unmanaged_more > 0}
          <p class="note more">
            {m.unmanaged_more({ count: configured.unmanaged_more })}
          </p>
        {/if}
      </section>
    {/if}
  {:else}
    <div class="settings">
      {#if problem !== undefined}
        <Value state="unknown" absent={problem} />
      {:else}
        <Skeleton width="18rem" label={m.waiting_answer()} />
      {/if}
    </div>
  {/if}

  <div
    class={["asked", { parted }]}
    role="status"
    aria-label={m.config_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#if configurer !== undefined}
      {#if standing !== undefined}
        {const told = $derived(
          interruptedBy(configurer.inflight(wholeStack), true),
        )}
        <section class="review" aria-labelledby={reviewId}>
          <h3 id={reviewId}>{m.config_review_title({ key: standing.key })}</h3>
          <p class="prose"><Said text={m.config_review_prose()} /></p>
          <Unfinished {told} />
          <div class="acts">
            {#if told.finishing}
              <Action
                acts="config-set"
                label={m.inflight_finish()}
                weight="firm"
                off={silent}
                onclick={() => {
                  configurer.onask({
                    doing: "config-set",
                    key: standing.key,
                    value: standing.value,
                    confirm: true,
                    wait: true,
                  });
                  landing();
                }}
              />
            {/if}
            {#if told.ready}
              <Action
                acts="config-set"
                label={m.action_config_yes({ key: standing.key })}
                weight="firm"
                off={silent}
                onclick={() => {
                  configurer.onask({
                    doing: "config-set",
                    key: standing.key,
                    value: standing.value,
                    confirm: true,
                    wait: false,
                  });
                  landing();
                }}
              />
            {/if}
            <Action
              label={m.action_leave_as_is()}
              onclick={() => {
                configurer.ondrop(standing.id);
                landing();
              }}
            />
          </div>
        </section>
      {/if}

      {#each rowsOf(work, (one) => one.id) as { key, row: one } (key)}
        {const said = $derived(readingOf(one))}
        {#snippet dropping()}
          <Action
            label={m.action_hide_record()}
            onclick={() => {
              configurer.ondrop(one.id);
              landing();
            }}
          />
        {/snippet}
        <Item
          state={said.state}
          eyebrow={said.eyebrow}
          title={titleOfDoing(one.doing, one.scoped)}
          prose={said.prose}
          lines={besideOf(one, telling)}
          actions={dropping}
        />
      {/each}
    {/if}
  </div>
</Panel>

<style>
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

  .settings {
    display: grid;
    margin: var(--sp-3) 0 0;
    padding: 0;
    list-style: none;
  }

  div.settings {
    padding: 0 var(--panel-pad) var(--sp-3);
  }

  .part {
    border-top: 1px solid var(--line);
  }

  .part > h3,
  .part > .prose,
  .more {
    padding: var(--sp-3) var(--panel-pad) 0;
  }

  .setting {
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
  }

  .row,
  .words {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .key {
    margin: 0 0 var(--sp-1);
    font-family: var(--mono);
    font-size: var(--text-note);
    font-weight: 600;
  }

  .note {
    margin: var(--sp-1) 0 0;
    font-size: var(--text-note);
    color: var(--faint);
  }

  .editor {
    display: grid;
    gap: var(--sp-3);
    margin: var(--sp-3) 0 0;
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

  .review {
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
