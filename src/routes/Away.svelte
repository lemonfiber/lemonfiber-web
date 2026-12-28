<script lang="ts">
  import Board from "./Board.svelte";
  import Banner from "../components/Banner.svelte";
  import * as m from "../paraglide/messages.js";
</script>

<!--
  A household member at an address that is one of the console's.

  Nothing is asked of lemonfiber for it: what the console draws belongs on no
  member's screen, and a read of it would only be refused. What is theirs is
  in the menu, which stands beside this.
-->
<Board>
  <Banner
    tone="watch"
    lead={m.member_away_lead()}
    prose={m.member_away_nothing()}
  />
</Board>
