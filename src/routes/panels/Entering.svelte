<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Field from "../../components/Field.svelte";
  import { ableHere } from "../../components/able";
  import { drawn } from "../../lib/able";
  import type { Enterer } from "../../lib/entering";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** The secret a service is held back waiting for, by its name. */
    secret: string;
    /** What entering it asks for. */
    enterer: Enterer;
  }

  let { secret, enterer }: Props = $props();

  /** What is typed into the box, until it is sent. */
  let typed = $state("");

  const able = ableHere();
  const enterable = $derived(drawn(able(), "settings-secret"));

  /** Send what was typed, and empty the box as it goes. */
  function enter(): void {
    const value = typed;
    typed = "";
    enterer.onask({ doing: "settings-secret", secret, value });
  }
</script>

<!--
  A box a secret a service waits for is typed into, hidden as it is typed and
  kept by nothing the browser keeps, and the control that sends it. What was
  typed leaves the box as it is sent and is shown nowhere again: lemonfiber
  answers with whose the secret is and what it restarted, never with it. Drawn
  only where the signed-in key can enter one.
-->
{#if enterable}
  <form
    class="entering"
    onsubmit={(event: SubmitEvent) => {
      event.preventDefault();
      enter();
    }}
  >
    <Field
      label={m.secret_enter_label({ secret })}
      value={typed}
      hint={m.secret_enter_hint()}
      purpose="key"
      oninput={(value: string) => {
        typed = value;
      }}
    />
    <Action
      acts="settings-secret"
      label={m.action_secret_enter({ secret })}
      weight="firm"
      off={enterer.busy || typed === ""}
      submits
    />
  </form>
{/if}

<style>
  .entering {
    display: grid;
    gap: var(--sp-2);
    justify-items: start;
  }
</style>
