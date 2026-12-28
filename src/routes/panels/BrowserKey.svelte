<script lang="ts">
  import { sentenceOf } from "../../lib/refused";
  import WayOut from "../../components/WayOut.svelte";
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Field from "../../components/Field.svelte";
  import type { Keyer } from "../keying.svelte";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** What keeping keys asks for, and what came of it. */
    keyer: Keyer;
    /** Whether authenticator metadata is kept, and so whether importing it is offered unasked. */
    metadataKept: boolean;
  }

  let { keyer, metadataKept }: Props = $props();

  const titleId = $props.id();
  const metadataId = `${titleId}-metadata`;
  const fileId = `${titleId}-file`;

  let name = $state("");
  let password = $state("");
  let metadata = $state<string | undefined>(undefined);

  const named = $derived(name.trim());
  const offeringMetadata = $derived(!metadataKept || keyer.metadataNamed);

  /** Register this browser's key under the name typed, letting go of the password at once. */
  function register(): void {
    keyer.onask({ doing: "device-key-register", name: named, password });
    password = "";
  }

  /** Import the metadata file chosen, letting go of the password and the file at once. */
  function importing(file: string): void {
    keyer.onask({
      doing: "device-key-metadata-import",
      metadata: file,
      password,
    });
    password = "";
    metadata = undefined;
  }

  /** Read the file chosen as text, or forget the last one where none is chosen. */
  async function chosen(files: FileList | null): Promise<void> {
    const file = files?.item(0) ?? undefined;
    metadata = file === undefined ? undefined : await file.text();
  }
</script>

<!--
  This browser's own key. Where the console is reached by its name over https,
  or over http on loopback, a security key or the authenticator built into the
  computer can be registered as a device key under a name, with the operator's
  password, which goes in that one request and is emptied as it is sent. Where
  no authenticator metadata is kept, or the last registration was refused for
  want of it, the signed file can be imported from here, with where to download
  it said. Where the console is reached otherwise, nothing is offered and a
  sentence says why. What lemonfiber or the browser answered is shown below.
-->
<section class="browser" aria-labelledby={titleId}>
  <h3 id={titleId}>{m.browser_title()}</h3>
  {#if !keyer.keyable}
    <p><Said text={m.browser_unkeyable()} /></p>
  {:else}
    <p><Said text={m.browser_prose()} /></p>
    <Field
      label={m.browser_name()}
      value={name}
      oninput={(value: string) => {
        name = value;
      }}
    />
    <Field
      label={m.keys_password()}
      value={password}
      purpose="secret"
      oninput={(value: string) => {
        password = value;
      }}
    />
    <div class="acts">
      <Action
        label={m.action_browser_register()}
        weight="firm"
        off={keyer.busy || named === "" || password === ""}
        onclick={register}
      />
    </div>
    {#if offeringMetadata}
      <section class="metadata" aria-labelledby={metadataId}>
        <h4 id={metadataId}>{m.metadata_title()}</h4>
        <p><Said text={m.metadata_prose()} /></p>
        <label for={fileId}>{m.metadata_file()}</label>
        <input
          id={fileId}
          type="file"
          accept=".jwt,application/jwt"
          onchange={(event) => {
            void chosen(event.currentTarget.files);
          }}
        />
        <div class="acts">
          {#if metadata === undefined}
            <Action label={m.action_metadata_import()} off />
          {:else}
            {const file = $derived(metadata)}
            <Action
              label={m.action_metadata_import()}
              off={keyer.busy || password === ""}
              onclick={() => {
                importing(file);
              }}
            />
          {/if}
        </div>
      </section>
    {/if}
  {/if}
  <div role="status" aria-label={m.browser_asked()}>
    {#if keyer.browserSaid !== undefined}
      <p><Said text={sentenceOf(keyer.browserSaid)} /></p>
      <WayOut told={keyer.browserSaid} />
    {/if}
  </div>
</section>

<style>
  .browser,
  .metadata {
    display: grid;
    gap: var(--sp-2);
    justify-items: start;
  }

  .browser {
    padding: var(--sp-4) var(--panel-pad) var(--sp-3);
    border-top: 1px solid var(--line);
  }

  h3,
  h4 {
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
  }

  p {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  label {
    font-size: var(--text-note);
    color: var(--muted);
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }
</style>
