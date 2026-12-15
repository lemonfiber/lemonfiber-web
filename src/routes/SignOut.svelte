<script lang="ts">
  import Action from "../components/Action.svelte";
  import { signOutHere, type SigningOut } from "./signout";
  import * as m from "../paraglide/messages.js";

  const signingOut = signOutHere();

  let asking = $state(false);

  async function signOut(leave: SigningOut): Promise<void> {
    asking = true;
    await leave();
    asking = false;
  }
</script>

<!--
  Signing out, wherever the sign-in is held above it, and nothing where it is
  not. Held off while the house is being asked, so a second press asks nothing.
-->
{#if signingOut !== undefined}
  <div class="leave">
    <Action
      label={m.shell_sign_out()}
      off={asking}
      onclick={() => {
        void signOut(signingOut);
      }}
    />
  </div>
{/if}

<style>
  .leave {
    margin-inline-start: auto;
  }
</style>
