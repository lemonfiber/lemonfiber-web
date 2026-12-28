<script lang="ts">
  import Action from "../components/Action.svelte";
  import * as m from "../paraglide/messages.js";
  import { rowsOf } from "../lib/rows";

  interface Props {
    /** The title or episode, by the id the shelf lists it under. */
    id: string;
    /** What it is called, so each control says which it flags. */
    name: string;
    /** The household's subtitle languages, by name, most wanted first. */
    languages: readonly string[];
    /** Flag the subtitle placed for it in one language, answering what to tell the member. */
    onflag: (id: string, language: string) => Promise<string>;
  }

  let { id, name, languages, onflag }: Props = $props();

  /** Whether the languages are offered to pick the wrong one from. */
  let choosing = $state(false);
  /** Whether a flag is being asked for. */
  let asking = $state(false);
  /** What the last flag came to, in the household's words. */
  let said = $state<string | undefined>(undefined);

  async function flag(language: string): Promise<void> {
    asking = true;
    said = await onflag(id, language);
    asking = false;
    choosing = false;
  }
</script>

<!--
  A wrong subtitle on one title or episode, flagged by the member watching it.
  The languages offered are the household's, by name alone, and what comes
  back says only whether another subtitle is being looked for.
-->
{#if languages.length > 0}
  <div class="flag">
    {#if choosing}
      <p class="which">{m.member_subtitle_pick()}</p>
      <div
        class="languages"
        role="group"
        aria-label={m.member_subtitle_which({ name })}
      >
        {#each rowsOf(languages, (language) => language) as { key, row: language } (key)}
          <Action
            label={language}
            off={asking}
            onclick={() => {
              void flag(language);
            }}
          />
        {/each}
        <Action
          label={m.member_subtitle_keep()}
          off={asking}
          onclick={() => {
            choosing = false;
          }}
        />
      </div>
    {:else}
      <Action
        label={m.member_subtitle_wrong()}
        onclick={() => {
          said = undefined;
          choosing = true;
        }}
      />
    {/if}
    {#if said !== undefined}
      <p class="came" role="status">{said}</p>
    {/if}
  </div>
{/if}

<style>
  .flag,
  .languages {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--sp-2);
  }

  .which,
  .came {
    flex-basis: 100%;
    margin: 0;
  }

  .came {
    color: var(--muted);
  }
</style>
