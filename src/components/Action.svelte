<script lang="ts">
  import type { ActionName } from "@lemonfiber/sdk-ts";
  import { ableHere } from "./able";
  import { drawn, revocable, unnamed, unnamedRevocation } from "../lib/able";
  import * as m from "../paraglide/messages.js";
  import type { Revocation } from "../lib/previewed";
  import type { Weight } from "../lib/weight";

  interface Props {
    /** The words on it, and the name it is announced by. */
    label: string;
    /** `firm` is the one thing being asked for; everything else is `quiet`. */
    weight?: Weight | undefined;
    /** Whether pressing it does nothing for now. */
    off?: boolean | undefined;
    /**
     * Whether this is the control a form is completed by. One form, one of
     * these; everything else standing in a form is a button and nothing else.
     */
    submits?: boolean | undefined;
    /** What pressing it does. */
    onclick?: (() => void) | undefined;
    /**
     * The action pressing it asks for. Where the signed-in key cannot use it,
     * the control is not drawn.
     */
    acts?: ActionName | undefined;
    /**
     * The revocation pressing it asks for, or previews. Where the signed-in key
     * cannot use it, the control is not drawn.
     */
    revokes?: Revocation | undefined;
  }

  let {
    label,
    weight = "quiet",
    off = false,
    submits = false,
    onclick,
    acts,
    revokes,
  }: Props = $props();

  const able = ableHere();
  const shown = $derived(
    (acts === undefined || drawn(able(), acts)) &&
      (revokes === undefined || revocable(able(), revokes)),
  );

  /** Whether the stack says of what it asks for something this page has no word for. */
  const outdated = $derived(
    (acts !== undefined && unnamed(able(), acts)) ||
      (revokes !== undefined && unnamedRevocation(able(), revokes)),
  );

  function pressed(event: MouseEvent): void {
    if (off) {
      event.preventDefault();
      return;
    }
    onclick?.();
  }
</script>

<!--
  Two weights and no third. A quiet control is outlined and takes the ground it
  sits on; a firm one is filled in lemon, and a screen has one of them.

  A button, never a styled link or a div: it is reachable by tab, pressed by
  space and enter, and named by its own words, none of which a rebuilt one
  gets for free.

  It is a button unless it is told it completes a form. A control inside a form
  defaults to submitting it, which is a second thing to press by accident; the
  one that does complete the form says so, and is what makes the enter key
  finish what was typed.

  A control asking for an action or a revocation the signed-in key cannot use is
  not drawn. Where the stack says of it something this page has no word for, a
  sentence stands in its place, naming it and saying the page has to be updated.

  A control with nothing to do for the moment submits nothing either, `aria-disabled` being a word to a reader and not a brake.

  A control with nothing to do for the moment says so rather than leaving the
  page: `disabled` takes a button out of the tab order, and a reader whose focus
  was on the button they just pressed would be left standing nowhere.

  Its words are allowed a second line. Every control names what it acts on, and
  a control that could not wrap would set a floor under the page's width that
  the narrowest window cannot meet.
-->
{#if shown}
  <button
    class={["act", { firm: weight === "firm", off }]}
    type={submits ? "submit" : "button"}
    aria-disabled={off}
    onclick={pressed}
  >
    <span class="word">{label}</span>
  </button>
{:else if outdated}
  <span class="outdated">{m.act_outdated({ act: label })}</span>
{/if}

<style>
  .word {
    /* Its own element so the interpolation is this node's only content. */
    display: contents;
  }

  .outdated {
    color: var(--muted);
    font-size: var(--text-control);
    overflow-wrap: anywhere;
  }

  /* The words wrap where they have to. A control is as wide as what it says,
     and what it says names what it acts on, so a row of them at 320 pixels is
     wider than the window unless the words are allowed a second line. The
     height is a floor rather than a measure for the same reason: one line
     reads exactly as it did, and two are not cropped to fit one. */
  .act {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: var(--ctl-h);
    max-width: 100%;
    padding: var(--sp-1) var(--sp-3);
    border: 1px solid var(--line);
    border-radius: var(--r-md);
    background: var(--paper);
    color: var(--muted);
    font-size: var(--text-control);
    text-align: center;
  }

  .act:not(.off):hover {
    border-color: var(--faint);
    color: var(--text);
  }

  /* Lemon is lemon in both themes, so what sits on it does not follow the ink
     that flips with them. */
  .firm {
    padding: var(--sp-1) var(--sp-4);
    border-color: var(--fiber-deep);
    background: var(--lemon);
    color: var(--on-lemon);
    font-size: var(--text-prose);
    font-weight: 600;
  }

  .firm:not(.off):hover {
    background: var(--lemon-bright);
  }

  /* Sunk into the ground it sits on rather than greyed out. The words keep the
     ink a quiet control's words carry, so what a control says is legible
     whether or not it can be pressed right now. */
  .off {
    background: var(--canvas);
    border-color: var(--line);
    color: var(--muted);
    cursor: default;
  }
</style>
