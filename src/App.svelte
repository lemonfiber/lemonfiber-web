<script lang="ts">
  import { untrack } from "svelte";
  import Skeleton from "./components/Skeleton.svelte";
  import SignedIn from "./routes/SignedIn.svelte";
  import Unloaded from "./routes/Unloaded.svelte";
  import Unlock from "./routes/Unlock.svelte";
  import type { Fetching, Sending } from "@lemonfiber/sdk-ts";
  import type { Authenticating } from "./api/webauthn";
  import type { Subscribing } from "./api/webpush";
  import { admitting, signingIn, type Offered } from "./api/admitting";
  import { inUse } from "./api/inuse";
  import { signedOut, type Parting } from "./api/signingout";
  import { forget, memberOf, remember, remembered } from "./api/token";
  import * as m from "./paraglide/messages.js";

  interface Props {
    /** Where lemonfiber is listening: the address this page was served from. */
    at: string;
    /** Where the key is kept for as long as this tab is open. */
    store: Storage;
    sending: Sending;
    fetching: Fetching;
    /** This browser's authenticator, where it has one. */
    authenticating?: Authenticating | undefined;
    /** This browser's push manager, where it has one. */
    subscribing?: Subscribing | undefined;
    /** Load the page again, where a screen's code did not arrive. */
    reloading: () => void;
  }

  let {
    at,
    store,
    sending,
    fetching,
    authenticating,
    subscribing,
    reloading,
  }: Props = $props();

  // Read once. Where the key is kept is settled before the page draws, and a
  // page that re-read it would take back a key the run has since refused.
  let token = $state<string | undefined>(untrack(() => remembered(store)));
  let member = $state<string | undefined>(untrack(() => memberOf(store)));
  let refused = $state(false);
  let said = $state<string | undefined>(undefined);
  let left = $state<Parting | undefined>(undefined);

  $effect(() => {
    document.title =
      token !== undefined && member === undefined
        ? m.product_name()
        : m.member_house();
  });

  $effect(() => {
    if (token === undefined || member === undefined) return;
    return inUse({ at, token, sending, fetching });
  });

  /** Put away whatever was drawn, and what this tab held to draw it. */
  function putAway(): void {
    forget(store);
    token = undefined;
    member = undefined;
  }

  /**
   * Put away whatever was drawn, and ask at the door again.
   *
   * What lemonfiber said is carried where it said something a member can
   * read; the console's refusals are the key's, and the door says that itself.
   * A refusal arriving once this tab holds nothing puts nothing away.
   */
  function turnedAway(words?: string): void {
    if (token === undefined) return;
    putAway();
    refused = true;
    said = words;
    left = undefined;
  }

  /**
   * Ask the house to end what this tab holds, then put it away whatever the
   * house answered, or whether it answered at all.
   */
  async function signOut(held: string): Promise<void> {
    const out = await signedOut({ at, token: held, sending, fetching });
    putAway();
    refused = false;
    said = undefined;
    left = out.ok ? "told" : "untold";
  }
</script>

<!--
  Either the page is carrying something this run takes, or it is asking for it.

  What it draws once it carries something follows from who the door said signed
  in: the operator's console for the key and the operator's own password, and a
  household member's own surface for a member. Nothing else chooses between them
  — not the address, not a setting, and not a build — and neither surface is a
  permission. lemonfiber decides what each request may have from the session it
  carries.

  Two things open it and both travel in the same header, so everything above the
  door holds one thing rather than two. A key is minted once per run; a session
  is exchanged for a password and lasts until it runs out or the password behind
  it changes. Whether either is still good is the run's answer alone — a page
  keeping its own copy of when a session ends would be a second opinion about
  who is admitted.

  A refusal is not something to retry with the same thing: whatever the page was
  holding, the run has stopped taking it. It is forgotten, and the door is
  asked again.

  Which of the two reasons this screen is here is carried with it. A console
  replaced mid-read leaves a reader looking at a screen they did not ask for,
  and one who cannot see it is told nothing at all unless the new screen says
  what happened.

  The console and a member's screens are each loaded by themselves once the door
  has said who signed in, so neither person waits for the other's.
-->
{#snippet loading()}
  <Skeleton width="18rem" label={m.waiting_answer()} />
{/snippet}
{#snippet unloaded()}
  <Unloaded onagain={reloading} />
{/snippet}
{#if token === undefined}
  <Unlock
    {refused}
    {said}
    {left}
    onsignin={(offered: Offered) => admitting({ at, sending }, offered)}
    onsigningin={(waiting?: string) => signingIn({ at, sending }, waiting)}
    onopen={(given: string, whose?: string) => {
      remember(store, given, whose);
      token = given;
      member = whose;
    }}
  />
{:else}
  <SignedIn {token} onsignout={signOut}>
    {#if member === undefined}
      {#await import("./routes/Setup.svelte")}
        {@render loading()}
      {:then { default: Setup }}
        <Setup
          reaching={{
            at,
            token,
            sending,
            fetching,
            authenticating,
            subscribing,
          }}
          onrefused={turnedAway}
        />
      {:catch}
        {@render unloaded()}
      {/await}
    {:else}
      {#await import("./routes/Member.svelte")}
        {@render loading()}
      {:then { default: Member }}
        <Member
          reaching={{ at, token, sending, fetching, subscribing }}
          {member}
          onrefused={turnedAway}
        />
      {:catch}
        {@render unloaded()}
      {/await}
    {/if}
  </SignedIn>
{/if}
