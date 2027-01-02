<script lang="ts">
  import Action from "../../components/Action.svelte";
  import Said from "../../components/Said.svelte";
  import Switch from "../../components/Switch.svelte";
  import type { Renewal } from "../../lib/tending";
  import * as m from "../../paraglide/messages.js";

  interface Props {
    /** Who gets a new way in. */
    name: string;
    /** Whether asking is under way, which silences the yes. */
    silent: boolean;
    /** Give it, with what was chosen. */
    onrenew: (renewal: Renewal) => void;
    /** Leave everything as it is. */
    onleave: () => void;
  }

  let { name, silent, onrenew, onleave }: Props = $props();

  /** Whether a one-time code is asked for as well. */
  let withCode = $state(false);

  /** Whether a device of theirs is lost. */
  let lost = $state(false);
</script>

<!--
  Giving one person a new way in: what that does to the one they have, and two
  choices that start off. A one-time code is for a television, and says who can
  use it. A lost device signs everybody out where the household asks for titles,
  which is said here and read once more, place by place, before it is done.
-->
<div class="renewing" role="group" aria-label={m.renew_title({ name })}>
  <p><Said text={m.renew_prose()} /></p>
  <div class="choice">
    <p><Said text={m.with_code_prose()} /></p>
    <Switch
      on={withCode}
      label={m.with_code()}
      onclick={() => {
        withCode = !withCode;
      }}
    />
  </div>
  <div class="choice">
    <p><Said text={m.renew_lost_prose()} /></p>
    <Switch
      on={lost}
      label={m.renew_lost()}
      onclick={() => {
        lost = !lost;
      }}
    />
  </div>
  <div class="acts">
    <Action
      acts="reissue"
      label={lost ? m.action_renew_read() : m.action_renew_yes()}
      weight="firm"
      off={silent}
      onclick={() => {
        onrenew({ name, withCode, lost });
      }}
    />
    <Action label={m.action_leave_as_is()} onclick={onleave} />
  </div>
</div>

<style>
  .renewing {
    display: grid;
    gap: var(--sp-3);
    max-width: 76ch;
    font-size: var(--text-prose);
    color: var(--muted);
  }

  p {
    margin: 0;
  }

  .choice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-3);
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-2);
  }
</style>
