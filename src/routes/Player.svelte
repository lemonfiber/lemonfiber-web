<script lang="ts">
  import Action from "../components/Action.svelte";
  import Skeleton from "../components/Skeleton.svelte";
  import Value from "../components/Value.svelte";
  import { played, type Stopped } from "../api/streaming";
  import type { Screen } from "./screening.svelte";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** Where playing the title stands, as lemonfiber answered it. */
    screen: Screen;
    /** It stopped for good, and why, in words a member reads. */
    onstop: (said: string) => void;
    /** Ask to play it again, where it plays nowhere. */
    onretry: () => void;
    /** Put the player away. */
    onclose: () => void;
  }

  let { screen, onstop, onretry, onclose }: Props = $props();

  /** Tells this player's heading apart from any other on the page. */
  const uid = $props.id();

  /** What each way a stream stops for good is said as. */
  const STOPPED: Readonly<Record<Stopped, () => string>> = {
    unreached: m.member_play_unreached,
    stopped: m.member_play_stopped,
  };

  /** Hand the stream to the element, and let it go however the player closes. */
  function streaming(source: string): (video: HTMLVideoElement) => () => void {
    return (video) => {
      const handed = played(video, source, (why) => {
        onstop(STOPPED[why]());
      });
      if (handed.at === "unplayable") {
        onstop(m.member_play_unplayable());
        return () => undefined;
      }
      return handed.stop;
    };
  }

  /** Opens the player over the page, and puts it away however it is closed. */
  function shown(dialog: HTMLDialogElement): () => void {
    dialog.showModal();
    const closed = (): void => {
      onclose();
    };
    dialog.addEventListener("close", closed);
    return () => {
      dialog.removeEventListener("close", closed);
      if (dialog.open) dialog.close();
    };
  }
</script>

<!--
  One title, playing, over the whole page.

  The stream is the address lemonfiber answered with, handed to the element as
  it came. Nothing here decides what may be played, asks for anything, or keeps
  a copy of what a member may watch: the address plays where lemonfiber and the
  door allow it, and stops where they do not.

  Where it plays nowhere, or stops for good, that is said with a way to ask for
  it again, rather than left looking as if it were about to start.
-->
<dialog class="player" aria-labelledby="{uid}-name" {@attach shown}>
  <header>
    <h2 id="{uid}-name">{screen.name}</h2>
    <Action label={m.member_title_close()} onclick={onclose} />
  </header>

  {#if screen.at === "asking"}
    <Skeleton width="16rem" label={m.waiting_answer()} />
  {:else if screen.at === "playing"}
    {#key screen.source}
      <video controls autoplay playsinline {@attach streaming(screen.source)}
      ></video>
    {/key}
  {:else}
    <div class="stopped" role="alert">
      <Value state="unknown" absent={screen.said} />
      <Action label={m.action_try_again()} onclick={onretry} />
    </div>
  {/if}
</dialog>

<style>
  .player {
    width: 100%;
    max-width: 100%;
    height: 100dvh;
    max-height: 100dvh;
    margin: 0;
    padding: var(--sp-4);
    color: var(--paper);
    background: var(--ink);
    border: 0;
  }

  .player::backdrop {
    background: var(--ink);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-3);
    margin-bottom: var(--sp-3);
  }

  h2 {
    margin: 0;
    font-family: var(--brandface);
    font-size: var(--text-unit);
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  video {
    display: block;
    width: 100%;
    max-height: calc(100dvh - 6rem);
    background: var(--ink);
  }

  .stopped {
    display: grid;
    gap: var(--sp-3);
    justify-items: start;
    padding: var(--panel-pad);
    color: var(--text);
    background: var(--paper);
    border-radius: var(--r-md);
  }
</style>
