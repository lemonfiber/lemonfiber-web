<script lang="ts">
  import Said from "../../components/Said.svelte";
  import Action from "../../components/Action.svelte";
  import Code from "../../components/Code.svelte";
  import Field from "../../components/Field.svelte";
  import Item from "../../components/Item.svelte";
  import Panel from "../../components/Panel.svelte";
  import type { Freshness } from "../../lib/freshness";
  import { certificateLines } from "../../lib/paired";
  import {
    standingMaterial,
    standingReading,
    type Pairer,
  } from "../../lib/pairing";
  import { readingOf, titleOfDoing } from "../../lib/work";
  import * as m from "../../paraglide/messages.js";
  import { rowsOf } from "../../lib/rows";
  import { besideOf, tellingHere } from "../telling";

  interface Props {
    /** What the pairing panel can ask for, and what has come of asking. */
    pairer: Pairer;
    /** When this panel's source last answered. */
    freshness: Freshness;
  }

  let { pairer, freshness }: Props = $props();

  /** What each job says while it runs. */
  const telling = tellingHere();

  const materialId = $props.id();
  const readingId = `${materialId}-reading`;

  /** The operator password typed for the yes, let go of as soon as it is sent. */
  let password = $state("");

  /** The region a row sits in, bound as soon as the panel draws one. */
  let asked!: HTMLDivElement;

  /** Put the reader where the row they were standing in was. */
  function landing(): void {
    asked.focus();
  }

  const standing = $derived(standingMaterial(pairer.work));
  const reading = $derived(standingReading(pairer.work));
  const parted = $derived(pairer.work.length > 0);
</script>

<!--
  Pairing the companion app with this stack.

  Each asking makes fresh material: the line a phone's code carries and a
  person types, with the short form of the certificate's fingerprint to check
  on the phone before it trusts this machine. It carries no password, and the
  phone still signs in with the operator's own. What would make every paired
  phone refuse this machine is said with it, now rather than when it happens.

  The line is drawn as the code a phone's camera reads, from exactly the text
  lemonfiber wrote, with the line itself beside it.

  Replacing the certificate phones pin is read first: asked bare it replaces
  nothing and answers with what it would do, drawn above its yes. The yes
  carries the name that reading gave itself and the operator password, typed
  beside it and let go of once sent. A replacement answers with the new
  material, drawn as fresh material is.
-->
<Panel title={m.panel_pairing()} {freshness} flush>
  <div class="scope">
    <p><Said text={m.pairing_prose()} /></p>
  </div>

  <div class="controls">
    <Action
      acts="companion-pair"
      label={m.action_pair()}
      weight="firm"
      off={pairer.busy}
      onclick={() => {
        pairer.onask({ doing: "companion-pair" });
        landing();
      }}
    />
    <Action
      acts="companion-certificate"
      label={m.action_certificate()}
      off={pairer.busy}
      onclick={() => {
        password = "";
        pairer.onask({ doing: "companion-certificate" });
        landing();
      }}
    />
  </div>

  <div
    class={["asked", { parted }]}
    role="status"
    aria-label={m.pairing_asked()}
    tabindex="-1"
    bind:this={asked}
  >
    {#if reading !== undefined}
      {const offered = $derived(reading)}
      {#key offered.offer}
        <section class="reading" aria-labelledby={readingId}>
          <h3 id={readingId}>{m.pairing_certificate_title()}</h3>
          <p class="prose">
            <Said
              text={m.pairing_certificate_prose({ offer: offered.offer })}
            />
          </p>
          <ul class="lines">
            {#each certificateLines(offered.report) as line, at (at)}
              <li><Said text={line} /></li>
            {/each}
          </ul>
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
              acts="companion-certificate"
              label={m.action_certificate_replace_yes({ offer: offered.offer })}
              weight="firm"
              off={pairer.busy || password === ""}
              onclick={() => {
                const given = password;
                password = "";
                pairer.onask({
                  doing: "companion-certificate",
                  offer: offered.offer,
                  password: given,
                });
                landing();
              }}
            />
            <Action
              label={m.action_leave_as_is()}
              onclick={() => {
                password = "";
                pairer.ondrop(offered.id);
                landing();
              }}
            />
          </div>
        </section>
      {/key}
    {/if}

    {#if standing !== undefined}
      <section class="material" aria-labelledby={materialId}>
        <h3 id={materialId}>{m.pairing_title()}</h3>
        <p class="prose"><Said text={m.pairing_written()} /></p>
        <code class="written">{standing.written}</code>
        <Code text={standing.written} label={m.pairing_code_said()} />
        <p class="prose"><Said text={m.pairing_compare()} /></p>
        <code class="form">{standing.compare}</code>
      </section>
    {/if}

    {#each rowsOf(pairer.work, (one) => one.id) as { key, row: one } (key)}
      {const said = $derived(readingOf(one))}
      {#snippet dropping()}
        <Action
          label={m.action_hide_record()}
          onclick={() => {
            pairer.ondrop(one.id);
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

  .reading {
    display: grid;
    gap: var(--sp-3);
    padding: var(--sp-4) var(--panel-pad);
    border-bottom: 1px solid var(--line);
    overflow-wrap: anywhere;
  }

  .lines {
    display: grid;
    gap: var(--sp-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .lines li {
    margin: 0;
    font-size: var(--text-prose);
    color: var(--muted);
    max-width: 76ch;
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }

  .material {
    display: grid;
    gap: var(--sp-2);
    padding: var(--sp-4) var(--panel-pad);
    border-bottom: 1px solid var(--line);
  }

  h3 {
    margin: 0;
    font-size: var(--text-item);
    font-weight: 600;
  }

  /* The line is typed character for character, so it is set in the figure
     face and broken anywhere rather than pushed past the panel's edge. */
  .written,
  .form {
    font-family: var(--mono);
    font-size: var(--text-prose);
    overflow-wrap: anywhere;
  }
</style>
