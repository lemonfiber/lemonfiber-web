<script lang="ts">
  import LetIn from "./LetIn.svelte";
  import LiveTV from "./LiveTV.svelte";
  import WhereToWatch from "./WhereToWatch.svelte";
  import type { Approving } from "./approving.svelte";
  import type { Hearing } from "./hearing.svelte";
  import type { Live } from "./live.svelte";
  import type { Instant } from "@lemonfiber/sdk-ts/contract";

  interface Props {
    /** The channels, the guide and the door, as lemonfiber answered them for the member. */
    hearing: Hearing;
    /** Where watching a channel stands. */
    live: Live;
    /** What the member's session can use, letting a device in among it or not. */
    approving: Approving;
    /** The moment the guide is drawn from, in seconds since the Unix epoch. */
    now: Instant;
  }

  let { hearing, live, approving, now }: Props = $props();
</script>

<!--
  The ways to watch beside the shelf: live TV where a channel is listed, the
  places the house can be reached at, and letting another device in where the
  session may. Each act not working right now is said where it is offered, and
  where no browser plays here, no channel is offered and the places say so.
-->
<LiveTV
  listed={hearing.listed}
  guide={hearing.guide}
  screen={live.screen}
  {now}
  onwatch={approving.plays ? live.watch : undefined}
  onguide={hearing.openGuide}
  onunguide={hearing.closeGuide}
  onstop={live.stopped}
  onretry={live.retry}
  onclose={live.close}
  stalled={approving.stalled("live-tv")}
/>
<WhereToWatch door={hearing.door} unset={approving.unset} />
{#if approving.offered}
  <LetIn onapprove={approving.approve} stalled={approving.stalled("sign-in")} />
{/if}
