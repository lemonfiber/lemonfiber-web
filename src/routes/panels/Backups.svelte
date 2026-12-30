<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Item from "../../components/Item.svelte";
  import Panel from "../../components/Panel.svelte";
  import Skeleton from "../../components/Skeleton.svelte";
  import Switch from "../../components/Switch.svelte";
  import Value from "../../components/Value.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import type { Freshness } from "../../lib/freshness";
  import type { Archives } from "../../lib/kept";
  import {
    questionOfKeep,
    standingListing,
    titleOfKept,
    type Keeper,
  } from "../../lib/upkeep";
  import { servicesOf, type Stack } from "../../lib/wire";
  import { readingOf } from "../../lib/work";
  import Marked from "./Marked.svelte";
  import { verbatim } from "../../lib/terms";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { refusedBy } from "../../lib/refused";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** What the backups panel can ask for, and what has come of asking. */
    keeper: Keeper;
    /** The backups this machine keeps, or why they could not be read. */
    archives: Reading<Archives> | undefined;
    /** Each service, any one of which can be backed up alone. */
    services: Reading<Stack> | undefined;
    /** When this panel's source last answered. */
    freshness: Freshness;
  }

  let { keeper, archives, services, freshness }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();

  const listingId = $props.id();

  /** The region a row sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /** Whether the archive is to be pointed at this machine's data location. */
  let repoint = $state(false);

  /** Put the reader where the row they were standing in was. */
  function landing(): void {
    asked.focus();
  }

  const work = $derived(
    keeper.work.filter(
      (one) => one.doing === "backup" || one.doing === "restore",
    ),
  );
  const standing = $derived(standingListing(work));
  const question = $derived(
    keeper.asked === undefined ? undefined : questionOfKeep(keeper.asked),
  );
  const silent = $derived(keeper.busy || question !== undefined);
  const names = $derived(archives?.ok === true ? archives.value.archives : []);
  const problem = $derived(
    archives?.ok === false ? refusedBy(archives.problem) : undefined,
  );
  const each = $derived(
    services?.ok === true ? servicesOf(services.value) : [],
  );
  const parted = $derived(
    question !== undefined || standing !== undefined || work.length > 0,
  );
</script>

<!--
  The backups this machine keeps, taking another, and putting one back.

  Taking a backup has nothing to read first, so it is asked about here before
  it is sent. Putting one back is asked for by the archive's name alone first,
  which changes nothing, and what comes back is the listing: what the archive
  covers, when it was taken and by which version, and whether it was taken
  against another data location than this machine's. The yes names the listing
  it was read in, and carries whether the archive is to be pointed at this
  machine's data location, which is a switch because it is the one choice the
  listing leaves open.

  Backing up one service alone is asked about the same way, naming it, and
  takes that service's settings and nothing else.

  Every archive's and service's control names it, because a reader listing the
  controls on a screen is given the names and nothing around them. Every
  control that takes its own row away hands focus to the region the row was
  in.
-->
<Panel
  title={m.panel_backups()}
  {freshness}
  reads="backups"
  answer={archives}
  flush
>
  <div class="scope">
    <p><Said text={m.backups_prose()} /></p>
  </div>

  <div class="controls" role="group" aria-label={m.backups_controls()}>
    <Action
      acts="backup"
      label={m.action_backup()}
      off={silent}
      onclick={() => {
        keeper.onask({ doing: "backup" });
      }}
    />
  </div>

  {#if names.length > 0}
    <ul class="archives" aria-label={m.backups_kept()}>
      {#each rowsOf(names, (archive) => archive) as { key, row: archive } (key)}
        <li class="archive">
          <p class="name">{archive}</p>
          <Action
            acts="restore"
            label={m.action_restore_listing({ archive })}
            off={silent}
            onclick={() => {
              repoint = false;
              keeper.onask({ doing: "restore", archive });
            }}
          />
        </li>
      {/each}
    </ul>
  {:else}
    <div class="archives">
      {#if archives?.ok === true}
        <Value state="known" absent={m.backups_none()} />
      {:else if problem !== undefined}
        <Value state="unknown" absent={problem} />
      {:else}
        <Skeleton width="18rem" label={m.waiting_answer()} />
      {/if}
    </div>
  {/if}

  {#if each.length > 0}
    <ul class="archives" aria-label={m.backups_services()}>
      {#each rowsOf(each, (service) => service.id) as { key, row: service } (key)}
        <li class="archive">
          <div>
            <p class="name">{service.name}</p>
            <Marked service={service.id} name={service.name} />
          </div>
          <Action
            acts="backup"
            label={m.action_backup_one({ name: service.name })}
            off={silent}
            onclick={() => {
              keeper.onask({
                doing: "backup",
                service: { id: service.id, name: service.name },
              });
            }}
          />
        </li>
      {/each}
    </ul>
  {:else}
    <div class="archives">
      {#if services?.ok === true}
        <Value state="known" absent={m.backups_services_none()} />
      {:else if services?.ok === false}
        <Value state="unknown" absent={refusedBy(services.problem)} />
      {:else}
        <Skeleton width="18rem" label={m.waiting_answer()} />
      {/if}
    </div>
  {/if}

  <div
    class={["asked", { parted }]}
    role="status"
    aria-label={m.backups_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#if keeper.asked !== undefined && question !== undefined}
      {const asking = $derived(keeper.asked)}
      {#snippet answering()}
        <Action
          acts={asking.doing}
          label={question.yes}
          weight="firm"
          onclick={() => {
            keeper.onask(asking);
            landing();
          }}
        />
        <Action
          label={m.action_leave_as_is()}
          onclick={() => {
            keeper.onleave();
            landing();
          }}
        />
      {/snippet}
      <Item
        state="stopped"
        eyebrow={question.eyebrow}
        title={question.title}
        prose={question.prose}
        actions={answering}
      />
    {/if}

    {#if standing !== undefined}
      <section class="listing" aria-labelledby={listingId}>
        <h3 id={listingId}>
          {m.backups_listing_title({ archive: standing.archive })}
        </h3>
        <p class="prose"><Said text={m.backups_listing_prose()} /></p>
        {#if standing.relocation !== undefined}
          <div class="choice">
            <p class="prose">
              <Said
                text={m.backups_repoint({
                  now: verbatim(standing.relocation.now),
                  was: verbatim(standing.relocation.was),
                })}
              />
            </p>
            <Switch
              on={repoint}
              label={m.backups_repoint_label()}
              onclick={() => {
                repoint = !repoint;
              }}
            />
          </div>
        {/if}
        <div class="controls">
          <Action
            acts="restore"
            label={m.action_restore_yes()}
            weight="firm"
            off={keeper.busy}
            onclick={() => {
              keeper.onask({
                doing: "restore",
                archive: standing.archive,
                offer: standing.agreement,
                repoint,
              });
              landing();
            }}
          />
          <Action
            label={m.action_leave_as_is()}
            onclick={() => {
              keeper.ondrop(standing.id);
              landing();
            }}
          />
        </div>
      </section>
    {/if}

    {#each rowsOf(work, (one) => one.id) as { key, row: one } (key)}
      {const read = $derived(readingOf(one))}
      {#snippet dropping()}
        <Action
          label={m.action_hide_record()}
          onclick={() => {
            keeper.ondrop(one.id);
            landing();
          }}
        />
      {/snippet}
      <Item
        state={read.state}
        eyebrow={read.eyebrow}
        title={titleOfKept(one)}
        prose={read.prose}
        lines={besideOf(one, telling)}
        actions={dropping}
      />
    {/each}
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

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
    padding: var(--sp-3) var(--panel-pad);
  }

  .archives {
    display: grid;
    margin: 0;
    padding: 0 0 var(--sp-3);
    list-style: none;
  }

  div.archives {
    padding: 0 var(--panel-pad) var(--sp-3);
  }

  .archive {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--sp-4);
    align-items: center;
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
  }

  .name {
    margin: 0;
    font-family: var(--mono);
    font-size: var(--text-note);
    overflow-wrap: anywhere;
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

  .listing {
    padding: var(--sp-4) 0 0;
    border-bottom: 1px solid var(--line);
  }

  .listing h3,
  .listing > .prose {
    padding: 0 var(--panel-pad);
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 0 0 var(--sp-1);
    font-size: var(--text-item);
    font-weight: 600;
  }

  .choice {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--sp-4);
    align-items: center;
    margin: var(--sp-3) 0 0;
    padding: var(--sp-3) var(--panel-pad);
    border-top: 1px solid var(--line);
    overflow-wrap: anywhere;
  }
</style>
