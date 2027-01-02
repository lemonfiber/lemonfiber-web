<script lang="ts">
  import { onMount } from "svelte";
  import Action from "../components/Action.svelte";
  import Banner from "../components/Banner.svelte";
  import Code from "../components/Code.svelte";
  import type { Coded, SignInCode, SigningIn } from "../api/admitting";
  import { pausing as waiting, type Pausing } from "../api/redeeming";
  import { A_SECOND, clockOf } from "../lib/instant";
  import { askingToTell } from "../lib/untold";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** Ask for a code, or ask whether the one waiting was approved. */
    onask: SigningIn;
    /** What being handed a member's session asks for. */
    onopen: (token: string, member?: string) => void;
    /** How the wait between one asking and the next is taken. */
    pausing?: Pausing | undefined;
  }

  let { onask, onopen, pausing = waiting }: Props = $props();

  /** How long to wait before asking again whether the code was approved. */
  const BETWEEN = 3 * A_SECOND;

  /** The code shown, while it waits on the member. */
  let shown = $state<SignInCode | undefined>(undefined);
  /** Why there is no code. */
  let said = $state<string | undefined>(undefined);
  /** Whether a code is being asked for. */
  let asking = $state(false);
  /** Whether this screen is still being looked at. */
  let here = true;

  const uid = $props.id();
  const byCode = `${uid}-by-code`;

  /** Why there is no code, asking them to tell the operator where nothing was heard. */
  function whyNoCode(came: Extract<Coded, { at: "declined" }>): string {
    return came.unheard === true ? askingToTell(came.said) : came.said;
  }

  /** Ask for a code, and follow it while it is shown. */
  async function ask(): Promise<void> {
    said = undefined;
    asking = true;
    const came = await onask();
    asking = false;
    if (came.at === "waiting") {
      shown = came.code;
      void follow(came.code.waiting);
    } else if (came.at === "admitted") {
      onopen(came.token, came.member);
    } else {
      said = whyNoCode(came);
    }
  }

  /**
   * Ask whether the code was approved, every few seconds, for as long as it is
   * the code shown and the screen is being looked at.
   */
  async function follow(handle: string): Promise<void> {
    for (;;) {
      await pausing(BETWEEN);
      if (!here || shown?.waiting !== handle) return;
      const came = await onask(handle);
      if (came.at === "admitted") {
        shown = undefined;
        onopen(came.token, came.member);
        return;
      }
      if (came.at === "declined") {
        shown = undefined;
        said = whyNoCode(came);
        return;
      }
    }
  }

  onMount(() => () => {
    here = false;
  });
</script>

<!--
  Signing in by a code, for a member of a house whose accounts an outside
  service keeps. The code is shown as lemonfiber answered it, with where it is
  approved as a link and as a code to scan from another device, and when it
  stops working. While it is shown, this screen asks every few seconds whether
  it was approved, and lets the member in once it was. The handle that finishes
  it is held here alone and goes nowhere but back to the door.
-->
<section aria-labelledby={byCode}>
  <h2 id={byCode}>{m.wayin_code_title()}</h2>
  <p class="prose">{m.wayin_code_prose()}</p>

  {#if said !== undefined}
    <div class="why">
      <Banner tone="alarm" lead={m.wayin_code_declined_lead()} prose={said} />
    </div>
  {/if}

  {#if shown === undefined}
    <Action
      label={said === undefined ? m.wayin_code_ask() : m.wayin_code_again()}
      off={asking}
      onclick={() => {
        void ask();
      }}
    />
  {:else}
    {#if shown.code !== undefined && shown.code !== null}
      <p class="code" aria-label={m.wayin_code_said()}>{shown.code}</p>
    {/if}
    {#if shown.approve_at !== undefined && shown.approve_at !== null}
      <p class="prose">{m.wayin_code_open_prose()}</p>
      <p class="open">
        <a href={shown.approve_at} target="_blank" rel="noopener noreferrer">
          {m.wayin_code_open()}
        </a>
      </p>
      <Code text={shown.approve_at} label={m.wayin_code_scan()} />
    {/if}
    <p class="prose" role="status">
      {m.wayin_code_lapses({ when: clockOf(shown.lapses_at) })}
    </p>
  {/if}
</section>

<style>
  section {
    margin-top: var(--sp-6);
    padding-top: var(--sp-5);
    border-top: 1px solid var(--line);
  }

  h2 {
    margin: 0 0 var(--sp-2);
    font-size: var(--text-item);
    font-weight: 600;
  }

  .prose {
    margin: 0 0 var(--sp-4);
    max-width: 62ch;
    color: var(--muted);
  }

  .why {
    margin: 0 0 var(--sp-5);
  }

  .code {
    margin: 0 0 var(--sp-4);
    font-family: var(--mono);
    font-size: var(--text-figure);
    letter-spacing: 0.1em;
  }

  .open {
    margin: 0 0 var(--sp-4);
  }
</style>
