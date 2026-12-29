<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Choice from "../../components/Choice.svelte";
  import Field from "../../components/Field.svelte";
  import Said from "../../components/Said.svelte";
  import Segmented from "../../components/Segmented.svelte";
  import {
    chosenFrom,
    everyAppetite,
    everyIndexerProtocol,
    everyLibrary,
    folderTyped,
    MOST_ID,
    MOST_PORT,
    NNTP_TLS_PORT,
    answerable,
    wholeTyped,
    indexerProtocolNamed,
    wordOfAppetite,
    wordOfIndexerProtocol,
    wordOfLibrary,
    type Answer,
    type Appetite,
    type Asking,
    type IndexerProtocol,
    type Library,
  } from "../../lib/wizard";
  import {
    carrying as guarded,
    type Given,
    type GuardQuestion,
  } from "../../lib/guarding";
  import Guarding from "./Guarding.svelte";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** The question setup is on. */
    step: Asking;
    /** What the tunnel step asks of the egress guard, in order. */
    guard: readonly GuardQuestion[];
    /** Whether a step is out, which silences the controls. */
    busy: boolean;
    /** Go back a step, offered first beside the step's own action. */
    onback: () => void;
    /** Send one answer. */
    onanswer: (answer: Answer) => void;
  }

  let { step, guard, busy, onback, onanswer }: Props = $props();

  let usenet = $state(false);
  let torrent = $state(false);
  let carrying = $state(true);
  let understood = $state(false);
  let guardSettings = $state<Given>({});
  let guardSecrets = $state<Given>({});
  let folder = $state("");
  let url = $state("");
  let key = $state("");
  let indexerProtocol = $state<IndexerProtocol | undefined>(undefined);
  let host = $state("");
  let port = $state(String(NNTP_TLS_PORT));
  let tls = $state(true);
  let user = $state("");
  let pass = $state("");
  let uid = $state("");
  let gid = $state("");
  let library = $state<Library>("container");
  let others = $state(false);
  let appetite = $state<Appetite>("problems-only");
  let autostart = $state(false);
  let watch = $state(false);

  /**
   * The answer as the form stands, or nothing while any part of it is
   * missing. A secret is let go of as the answer is sent.
   */
  const typed = $derived.by((): Answer | undefined => {
    switch (step) {
      case "protocols":
        return { protocols: { usenet, torrent } };
      case "vpn":
        if (carrying) return guarded(guard, guardSettings, guardSecrets);
        return understood ? { vpn: "absent" } : undefined;
      case "data-location": {
        const path = folderTyped(folder);
        return path === undefined ? undefined : { "data-location": path };
      }
      case "credentials":
        return url.trim() === "" || key === ""
          ? undefined
          : { credentials: { url: url.trim(), key } };
      case "indexer-protocol":
        return indexerProtocol === undefined
          ? undefined
          : { "indexer-protocol": indexerProtocol };
      case "provider":
        return providerTyped();
      case "service-user": {
        const u = wholeTyped(uid, 0, MOST_ID);
        const g = wholeTyped(gid, 0, MOST_ID);
        return u === undefined || g === undefined
          ? undefined
          : { "service-user": [u, g] };
      }
      case "library":
        return { library };
      case "household":
        return { household: others };
      case "notifications":
        return { notifications: appetite };
      case "autostart":
        return { autostart };
      case "watch":
        return { watch };
      default:
        return undefined;
    }
  });

  /** The provider login as typed, or nothing while any part is missing. */
  function providerTyped(): Answer | undefined {
    const at = wholeTyped(port, 1, MOST_PORT);
    if (host.trim() === "" || user.trim() === "" || pass === "")
      return undefined;
    if (at === undefined) return undefined;
    return {
      provider: { host: host.trim(), port: at, tls, user: user.trim(), pass },
    };
  }

  /** Send the answer, letting go of any secret it carried. */
  function send(answer: Answer): void {
    onanswer(answer);
    key = "";
    pass = "";
    guardSecrets = {};
  }

  /** Whether the step offers going on with nothing entered. */
  const skippable = $derived(step === "credentials" || step === "provider");

  /** What is still missing while the answer cannot be sent. */
  const missing = $derived.by(() => {
    if (!answerable(step)) return m.act_unrecognised();
    if (step === "indexer-protocol") return m.wizard_missing_chosen();
    if (step !== "vpn") return m.wizard_missing();
    return carrying ? m.wizard_guard_missing() : m.wizard_missing_understood();
  });

  /** The label the answer is sent with. */
  const forward = $derived(
    step === "credentials" || step === "provider"
      ? m.action_wizard_check()
      : m.action_wizard_continue(),
  );
</script>

<!--
  The form for the question setup is on, and nothing else. Each step's fields
  are its own, and the answer is sent only once every part of it is there. A
  key or a password goes in that one request and is cleared as it is sent.
  Turning encryption off says what that exposes. Going through a tunnel asks
  what the tunnel service needs, and its keys and passwords are cleared as the
  answer is sent. Going without a VPN is sent
  only once the operator says they understand that everyone they share with
  will see their home address. Every switch has its words beside it, and while
  the answer cannot be sent a line under the actions says what is missing.
  Which protocol the indexer serves is asked with neither taken, and sent only
  once one is chosen.
-->
<div class="answering">
  {#if step === "protocols"}
    <Choice
      words={m.wizard_usenet()}
      on={usenet}
      onclick={() => {
        usenet = !usenet;
      }}
    />
    <Choice
      words={m.wizard_torrents()}
      on={torrent}
      onclick={() => {
        torrent = !torrent;
      }}
    />
  {:else if step === "vpn"}
    <Segmented
      label={m.wizard_vpn_said()}
      options={[
        { value: "carrying", label: m.wizard_vpn_carrying() },
        { value: "absent", label: m.wizard_vpn_absent() },
      ]}
      selected={carrying ? "carrying" : "absent"}
      onselect={(value: string) => {
        carrying = value !== "absent";
        understood = false;
      }}
    />
    {#if carrying && guard.length > 0}
      <Guarding
        questions={guard}
        settings={guardSettings}
        secrets={guardSecrets}
        onsetting={(setting: string, value: string) => {
          guardSettings = { ...guardSettings, [setting]: value };
        }}
        onsecret={(secret: string, value: string) => {
          guardSecrets = { ...guardSecrets, [secret]: value };
        }}
      />
    {/if}
    {#if !carrying}
      <p class="caution"><Said text={m.wizard_vpn_confirm()} /></p>
      <Choice
        words={m.wizard_vpn_understood()}
        on={understood}
        onclick={() => {
          understood = !understood;
        }}
      />
    {/if}
  {:else if step === "data-location"}
    <Field
      label={m.wizard_data_folder()}
      value={folder}
      hint={m.wizard_data_hint()}
      purpose="path"
      oninput={(value: string) => {
        folder = value;
      }}
    />
  {:else if step === "credentials"}
    <Field
      label={m.wizard_indexer_url()}
      value={url}
      hint={m.wizard_indexer_url_hint()}
      purpose="address"
      oninput={(value: string) => {
        url = value;
      }}
    />
    <Field
      label={m.wizard_indexer_key()}
      value={key}
      purpose="secret"
      oninput={(value: string) => {
        key = value;
      }}
    />
  {:else if step === "indexer-protocol"}
    <Segmented
      label={m.wizard_indexer_kind_said()}
      options={everyIndexerProtocol.map((one) => ({
        value: one,
        label: wordOfIndexerProtocol(one),
      }))}
      selected={indexerProtocol ?? ""}
      onselect={(value: string) => {
        indexerProtocol = indexerProtocolNamed(value);
      }}
    />
  {:else if step === "provider"}
    <Field
      label={m.wizard_provider_host()}
      value={host}
      hint={m.wizard_provider_host_hint()}
      purpose="address"
      oninput={(value: string) => {
        host = value;
      }}
    />
    <Field
      label={m.wizard_provider_port()}
      value={port}
      oninput={(value: string) => {
        port = value;
      }}
    />
    <Choice
      words={m.wizard_provider_tls()}
      on={tls}
      onclick={() => {
        tls = !tls;
      }}
    />
    {#if !tls}
      <p class="caution"><Said text={m.wizard_provider_plain()} /></p>
    {/if}
    <Field
      label={m.wizard_provider_user()}
      value={user}
      purpose="who"
      oninput={(value: string) => {
        user = value;
      }}
    />
    <Field
      label={m.wizard_provider_pass()}
      value={pass}
      purpose="secret"
      oninput={(value: string) => {
        pass = value;
      }}
    />
  {:else if step === "service-user"}
    <Field
      label={m.wizard_user_id()}
      value={uid}
      oninput={(value: string) => {
        uid = value;
      }}
    />
    <Field
      label={m.wizard_group_id()}
      value={gid}
      oninput={(value: string) => {
        gid = value;
      }}
    />
  {:else if step === "library"}
    <Segmented
      label={m.wizard_library_title()}
      options={everyLibrary.map((one) => ({
        value: one,
        label: wordOfLibrary(one),
      }))}
      selected={library}
      onselect={(value: string) => {
        library = chosenFrom(everyLibrary, value, library);
      }}
    />
    <p class="prose"><Said text={m.wizard_library_host_prose()} /></p>
  {:else if step === "household"}
    <Segmented
      label={m.wizard_household_title()}
      options={[
        { value: "alone", label: m.wizard_household_alone() },
        { value: "others", label: m.wizard_household_others() },
      ]}
      selected={others ? "others" : "alone"}
      onselect={(value: string) => {
        others = value === "others";
      }}
    />
  {:else if step === "notifications"}
    <Segmented
      label={m.wizard_notifications_title()}
      options={everyAppetite.map((one) => ({
        value: one,
        label: wordOfAppetite(one),
      }))}
      selected={appetite}
      onselect={(value: string) => {
        appetite = chosenFrom(everyAppetite, value, appetite);
      }}
    />
  {:else if step === "autostart"}
    <Choice
      words={m.wizard_autostart_on()}
      on={autostart}
      onclick={() => {
        autostart = !autostart;
      }}
    />
    <p class="caution"><Said text={m.wizard_autostart_off()} /></p>
  {:else if step === "watch"}
    <Choice
      words={m.wizard_watch_on()}
      on={watch}
      onclick={() => {
        watch = !watch;
      }}
    />
    <p class="caution"><Said text={m.wizard_watch_off()} /></p>
    <p class="caution"><Said text={m.wizard_watch_first_minutes()} /></p>
  {/if}

  <div class="acts">
    <Action label={m.action_wizard_back()} off={busy} onclick={onback} />
    {#if typed === undefined}
      <Action label={forward} weight="firm" off />
    {:else}
      {const answer = $derived(typed)}
      <Action
        label={forward}
        weight="firm"
        off={busy}
        onclick={() => {
          send(answer);
        }}
      />
    {/if}
    {#if skippable}
      <Action
        label={m.action_wizard_none_yet()}
        off={busy}
        onclick={() => {
          send(
            step === "credentials" ? { credentials: null } : { provider: null },
          );
        }}
      />
    {/if}
  </div>
  {#if typed === undefined}
    <p class="missing">{missing}</p>
  {/if}
</div>

<style>
  .answering {
    display: grid;
    gap: var(--sp-3);
    justify-self: stretch;
    justify-items: start;
  }

  /* A field takes the width it is given, up to the measure it sets itself,
     and a choice of a few takes the same measure, so its options read whole
     rather than wrapping inside a box sized to the narrowest of them. */
  .answering > :global(.field) {
    justify-self: stretch;
  }

  .answering > :global(.seg) {
    justify-self: stretch;
    max-width: 30rem;
  }

  .caution {
    margin: 0;
    max-width: 68ch;
    padding: var(--sp-2) var(--sp-3);
    border-left: 0.1875rem solid var(--warn);
    background: var(--warn-tint);
    font-size: var(--text-prose);
  }

  .missing {
    margin: 0;
    font-size: var(--text-control);
    color: var(--muted);
  }

  .prose {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 68ch;
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }
</style>
