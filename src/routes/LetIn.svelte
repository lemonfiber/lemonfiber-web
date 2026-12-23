<script lang="ts">
  import Action from "../components/Action.svelte";
  import Field from "../components/Field.svelte";
  import Panel from "../components/Panel.svelte";
  import Stalled from "./Stalled.svelte";
  import type { Freshness } from "../lib/freshness";
  import type { Obstacle } from "../lib/obstacle";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** Let in the device showing a code, answering what to tell the member. */
    onapprove: (code: string) => Promise<string>;
    /** What stands in the way of letting a device in right now, where lemonfiber said so. Left out, nothing is said. */
    stalled?: Obstacle | undefined;
  }

  let { onapprove, stalled }: Props = $props();

  const UNSTAMPED: Freshness = { kind: "never" };

  /** The code as typed so far. */
  let code = $state("");
  /** Whether a code is being asked with. */
  let asking = $state(false);
  /** What the last code came to, in the household's words. */
  let said = $state<string | undefined>(undefined);

  async function letIn(): Promise<void> {
    asking = true;
    said = undefined;
    said = await onapprove(code.trim());
    code = "";
    asking = false;
  }
</script>

<!--
  Another device of the member's own, let in by the code its app shows: one
  box for the code and one press. What comes back says only whether it can
  play now or why not, and the box is emptied once it has, so the code is
  never held past asking with it. Where signing a device in is not working
  right now, lemonfiber's words for it are said above the box.
-->
<Panel stamped="quiet" title={m.member_device_title()} freshness={UNSTAMPED}>
  <p class="line">{m.member_device_prose()}</p>
  <Stalled obstacle={stalled} />
  <form
    onsubmit={(event: SubmitEvent) => {
      event.preventDefault();
      void letIn();
    }}
  >
    <Field
      label={m.member_device_code()}
      value={code}
      hint={m.member_device_hint()}
      figure
      purpose="code"
      oninput={(typed: string) => {
        code = typed;
      }}
    />
    <Action
      label={m.member_device_let_in()}
      weight="firm"
      off={asking || code.trim() === ""}
      submits
    />
  </form>
  {#if said !== undefined}
    <p class="line" role="status"><span class="word">{said}</span></p>
  {/if}
</Panel>

<style>
  .line {
    margin: 0;
    max-width: 62ch;
    font-size: var(--text-prose);
    color: var(--text);
  }

  form {
    display: grid;
    justify-items: start;
    margin-top: var(--sp-4);
  }

  .word {
    /* Its own element so the interpolation is this node's only content. */
    display: contents;
  }
</style>
