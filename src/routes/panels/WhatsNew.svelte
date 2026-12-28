<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Panel from "../../components/Panel.svelte";
  import Said from "../../components/Said.svelte";
  import Value from "../../components/Value.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import type { Freshness } from "../../lib/freshness";
  import { whenOf } from "../../lib/instant";
  import {
    freshNews,
    requestLine,
    updateLines,
    type News,
    type Noticed,
  } from "../../lib/news";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { refusedBy } from "../../lib/refused";

  interface Props {
    /** Everything the stack lists as new, or why it could not be read. */
    news: Reading<News>;
    /** What this browser saw of each kind when it last looked. */
    noticed: Noticed;
    /** When this panel's source last answered. */
    freshness: Freshness;
    /** Take everything listed in this answer as seen. */
    onseen: (news: News) => void;
  }

  let { news, noticed, freshness, onseen }: Props = $props();

  const unreadSaid: Readonly<Partial<Record<string, () => string>>> = {
    problems: m.news_unread_problems,
    requests: m.news_unread_requests,
    updates: m.news_unread_updates,
  };
</script>

<!--
  What is new since this browser last looked: problems, requests and updates,
  each listed ahead of the first one seen before. A kind the stack could not
  read says so, rather than reading as nothing new. What was seen is kept in
  this browser alone, and taking everything as seen is the operator's to ask.
-->
<Panel title={m.panel_news()} {freshness} reads="news" answer={news} flush>
  {#if news.ok}
    {const told = $derived(freshNews(news.value, noticed))}
    {const anything = $derived(
      told.problems.length + told.requests.length + told.updates.length > 0,
    )}
    <div class="scope">
      {#each rowsOf(news.value.unread, (kind) => kind) as { key, row: kind } (key)}
        <p><Said text={(unreadSaid[kind] ?? m.said_unrecognised)()} /></p>
      {/each}
      {#if !anything}
        <p><Said text={m.news_none()} /></p>
      {/if}
    </div>
    {#if told.problems.length > 0}
      <h3>{m.news_kind_problems()}</h3>
      <ul aria-label={m.news_kind_problems()}>
        {#each rowsOf(told.problems, (one) => `${one.check}@${String(one.onset)}`) as { key, row: one } (key)}
          <li>
            <p>{one.summary}</p>
            <p>{m.news_problem_since({ when: whenOf(one.onset) })}</p>
          </li>
        {/each}
      </ul>
    {/if}
    {#if told.requests.length > 0}
      <h3>{m.news_kind_requests()}</h3>
      <ul aria-label={m.news_kind_requests()}>
        {#each rowsOf(told.requests, (one) => one.request) as { key, row: one } (key)}
          <li><p>{requestLine(one)}</p></li>
        {/each}
      </ul>
    {/if}
    {#if told.updates.length > 0}
      <h3>{m.news_kind_updates()}</h3>
      <ul aria-label={m.news_kind_updates()}>
        {#each rowsOf(told.updates, (one) => one.version) as { key, row: one } (key)}
          <li>
            {#each updateLines(one) as line, at (at)}
              <p>{line}</p>
            {/each}
          </li>
        {/each}
      </ul>
    {/if}
    {#if anything}
      <div class="seen">
        <Action
          label={m.action_news_seen()}
          onclick={() => {
            onseen(news.value);
          }}
        />
      </div>
    {/if}
  {:else}
    <div class="scope">
      <Value state="unknown" absent={refusedBy(news.problem)} />
    </div>
  {/if}
</Panel>

<style>
  .scope {
    display: grid;
    gap: var(--sp-2);
    padding: var(--sp-4) var(--panel-pad) var(--sp-3);
  }

  .scope:empty {
    display: none;
  }

  p {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 0;
    padding: var(--sp-3) var(--panel-pad) var(--sp-1);
    font-size: var(--text-item);
    font-weight: 600;
  }

  ul {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    gap: var(--sp-1);
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
  }

  li > p:first-child {
    color: var(--text);
  }

  .seen {
    display: flex;
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
  }
</style>
