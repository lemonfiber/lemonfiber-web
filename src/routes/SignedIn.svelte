<script lang="ts">
  import type { Snippet } from "svelte";
  import { holdSignOut } from "./signout";

  interface Props {
    /** What this tab is signed in with. */
    token: string;
    /** What signing out of it asks for. */
    onsignout: (token: string) => Promise<void>;
    /** The surface signed in. */
    children: Snippet;
  }

  let { token, onsignout, children }: Props = $props();

  holdSignOut(() => onsignout(token));
</script>

<!--
  Whatever is drawn for a sign-in, with signing out of it held for the header
  every signed-in screen shares.
-->
{@render children()}
