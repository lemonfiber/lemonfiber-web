<script lang="ts">
  import Board from "./Board.svelte";
  import Banner from "../components/Banner.svelte";
  import Alerts from "./panels/Alerts.svelte";
  import Readout from "./panels/Readout.svelte";
  import Catalogue from "./panels/Catalogue.svelte";
  import Configuration from "./panels/Configuration.svelte";
  import Copy from "./panels/Copy.svelte";
  import Credentials from "./panels/Credentials.svelte";
  import Line from "./panels/Line.svelte";
  import Outbound from "./panels/Outbound.svelte";
  import Pairing from "./panels/Pairing.svelte";
  import Plugins from "./panels/Plugins.svelte";
  import Glossary from "./panels/Glossary.svelte";
  import Keys from "./panels/Keys.svelte";
  import Phones from "./panels/Phones.svelte";
  import Woken from "./panels/Woken.svelte";
  import Waking from "./panels/Waking.svelte";
  import type { Keyer } from "./keying.svelte";
  import Quality from "./panels/Quality.svelte";
  import Subtitles from "./panels/Subtitles.svelte";
  import Updates from "./panels/Updates.svelte";
  import Wiring from "./panels/Wiring.svelte";
  import Values from "./panels/Values.svelte";
  import type { Reading } from "@lemonfiber/sdk-ts";
  import type { Configured } from "../lib/configured";
  import type { Configurer } from "../lib/configuring";
  import type { Subtitles as Subtitled } from "../lib/subtitled";
  import type { Subtitler } from "../lib/subtitling";
  import type { Alerts as Told } from "../lib/alerts";
  import { notifiedReadout, type Notified } from "../lib/notifying";
  import {
    readableOnThePath,
    servedReadout,
    settledReadout,
    stackReadout,
    type Served,
    type Settled,
    type Stack,
  } from "../lib/machine";
  import { toldBy } from "../lib/readout";
  import type { Catalogue as Held, Provenance } from "../lib/catalogue";
  import type { Standing, Versions } from "../lib/copy";
  import { calledBy, waitingIn, type Inventory } from "../lib/credentials";
  import type { Freshness } from "../lib/freshness";
  import type { Leaving } from "../lib/leaving";
  import type { Pairer } from "../lib/pairing";
  import type { Shared } from "../lib/shared";
  import type { Sharer } from "../lib/sharing";
  import type { Tuned } from "../lib/tuned";
  import type { Tuner } from "../lib/tuning";
  import type { Filler } from "../lib/filling";
  import type { Plugger } from "../lib/plugging";
  import type { Revoker } from "../lib/revoking";
  import type { Valuer } from "../lib/valuing";
  import type { Enterer } from "../lib/entering";
  import type { Values as Read } from "../lib/values";
  import type { Updater } from "../lib/updating";
  import type { Wiring as Wired } from "../lib/wiring";
  import type { Plugins as Installs } from "../lib/plugins";
  import type { PluginCatalogue } from "../lib/catalogued";
  import type { Vocabulary } from "../lib/glossary";
  import type { Definer } from "./defining.svelte";
  import { holdChooser } from "./choosers";
  import { holdEnterer } from "./enterers";
  import { holdMarks } from "./marking";
  import { refusedBy } from "../lib/refused";
  import type { Stack as Services } from "../lib/wire";
  import * as m from "../paraglide/messages.js";

  interface Props {
    /** The quality choice in force, or why it could not be read. */
    quality: Reading<Tuned> | undefined;
    /** Where finding subtitles stands, or why it could not be read. */
    subtitles?: Reading<Subtitled> | undefined;
    /** Every setting, or why they could not be read. */
    settings?: Reading<Configured> | undefined;
    /** How the line is shared, or why it could not be read. */
    line?: Reading<Shared> | undefined;
    /** Everything that leaves this machine, or why it could not be read. */
    outbound?: Reading<Leaving> | undefined;
    /** Every credential the stack holds, or why they could not be read. */
    credentials?: Reading<Inventory> | undefined;
    /** The versions in play, or why they could not be read. */
    versions?: Reading<Versions> | undefined;
    /** Where this copy stands against the newest release, or why it could not be read. */
    standing?: Reading<Standing> | undefined;
    /** What each service is for, or why it could not be read. */
    catalogue?: Reading<Held> | undefined;
    /** How each service stands, or why it could not be read. */
    services?: Reading<Services> | undefined;
    /** Where each service comes from, or why it could not be read. */
    provenance?: Reading<Provenance> | undefined;
    /** What the operator is told about, or why it could not be read. */
    alerts?: Reading<Told> | undefined;
    /** Where alerts go, or why it could not be read. */
    notify?: Reading<Notified> | undefined;
    /** How the console itself is served, or why it could not be read. */
    served?: Reading<Served> | undefined;
    /** How the stack runs without lemonfiber, or why it could not be read. */
    stack?: Reading<Stack> | undefined;
    /** What setup settled, or why it could not be read. */
    settled?: Reading<Settled> | undefined;
    /** What the stack wires to what, or why it could not be read. */
    wiring?: Reading<Wired> | undefined;
    /** The plugins on this machine, or why they could not be read. */
    plugins?: Reading<Installs> | undefined;
    /** What the plugin catalogue offers, or why it could not be read. */
    offering?: Reading<PluginCatalogue> | undefined;
    /** Every setting and secret the services read, or why they could not be read. */
    values?: Reading<Read> | undefined;
    /** Every word lemonfiber explains, or why they could not be read. */
    glossary?: Reading<Vocabulary> | undefined;
    /** What asking lemonfiber about one word asks for. Left out where nothing answers it. */
    definer?: Definer | undefined;
    /** When this screen's sources last answered. */
    freshness: Freshness;
    /**
     * What can be asked about the quality choice. Left out where nothing
     * answers it.
     */
    tuner?: Tuner | undefined;
    /**
     * What fetching subtitles and proving their wiring asks for. Left out
     * where nothing answers it.
     */
    subtitler?: Subtitler | undefined;
    /** What can be asked about the settings. Left out where nothing answers it. */
    configurer?: Configurer | undefined;
    /** What declaring the line asks for. Left out where nothing answers it. */
    sharer?: Sharer | undefined;
    /**
     * What choosing which service fills a capability asks for. Left out where
     * nothing answers it.
     */
    filler?: Filler | undefined;
    /** What acting on a plugin asks for, and what came of it. */
    plugger?: Plugger | undefined;
    /** What ending a plugin's grant asks for, and what came of it. */
    revoker?: Revoker | undefined;
    /** What changing the settings the services read asks for, and what came of it. */
    valuer?: Valuer | undefined;
    /** What entering a secret a service waits for asks for, and what came of it. */
    enterer?: Enterer | undefined;
    /** What keeping integration keys asks for. Left out where nothing answers it. */
    keyer?: Keyer | undefined;
    /** What updating the stack asks for. Left out where nothing answers it. */
    updater?: Updater | undefined;
    /** What pairing a phone asks for. Left out where nothing answers it. */
    pairer?: Pairer | undefined;
  }

  let {
    quality,
    subtitles,
    settings,
    line,
    outbound,
    credentials,
    versions,
    standing,
    catalogue,
    services,
    provenance,
    alerts,
    notify,
    served,
    stack,
    settled,
    wiring,
    plugins,
    offering,
    values,
    glossary,
    definer,
    freshness,
    tuner,
    subtitler,
    filler,
    plugger,
    revoker,
    valuer,
    enterer,
    keyer,
    configurer,
    sharer,
    updater,
    pairer,
  }: Props = $props();

  holdMarks(() => services);
  holdEnterer(() => enterer);

  /** The wiring panel, once it is drawn, where a filler is chosen. */
  let wiringPanel = $state<{ readonly land: () => void } | undefined>();
  holdChooser(() =>
    filler === undefined || wiringPanel === undefined
      ? undefined
      : { filler, land: wiringPanel.land },
  );

  const delivered = $derived(toldBy(notify, notifiedReadout));
  const serving = $derived(toldBy(served, servedReadout));
  const running = $derived(toldBy(stack, stackReadout));
  const setUp = $derived(toldBy(settled, settledReadout));
  const waiting = $derived(waitingIn(credentials));
  const called = $derived(calledBy(credentials));
  const unmarked = $derived(
    services?.ok === false ? refusedBy(services.problem) : undefined,
  );
  const exposed = $derived(
    served?.ok === true && readableOnThePath(served.value),
  );
</script>

<!--
  How the stack is set up, and what can be changed about it from here: the
  quality new media is fetched at, where finding subtitles stands, every
  setting lemonfiber keeps, every
  setting and secret the services read with each service held back, how the line
  is shared, everything that leaves this machine, what the operator is told
  about and where it goes, every credential the stack holds and each grant of one to a plugin,
  how this console is served, how the stack runs without lemonfiber, what setup
  settled, the versions the stack stands on, what the stack holds and where each service
  comes from, what it wires to what, the plugins on this machine and what the
  plugin catalogue offers, this copy of
  lemonfiber, pairing the companion app, the integration keys, the phones'
  hardware keys and the phones that can be woken, whether a browser may be
  woken and waking this one, and every word
  lemonfiber explains.

  The readings are asked for together on the way in, and stamped together.
  The line is drawn where it was read or can be declared.
  Where the console is served to the network without encryption, an alarm
  stands at the top on every visit until it is served encrypted.
  Where how the services stand could not be read, that is said once at the top,
  since a service listed without a mark then says nothing of how it stands.
-->
<Board>
  {#if exposed}
    <Banner
      tone="alarm"
      lead={m.served_alarm_lead()}
      prose={m.served_alarm_prose()}
    />
  {/if}
  {#if unmarked !== undefined}
    <Banner tone="watch" lead={m.marked_unread()} prose={unmarked} />
  {/if}
  <Quality {quality} {freshness} {tuner} />

  <Subtitles {subtitles} {freshness} {subtitler} />

  <Configuration {settings} {values} {freshness} {configurer} />
  <Values {values} {freshness} {valuer} {enterer} />

  {#if line !== undefined || sharer !== undefined}
    <Line {line} {freshness} {sharer} />
  {/if}
  <Outbound {outbound} {freshness} {configurer} />
  <Alerts {alerts} {freshness} />
  {#if delivered !== undefined}
    <Readout
      title={m.panel_notify()}
      reads="notify"
      prose={m.notify_prose()}
      named={m.notify_said()}
      readout={delivered}
      {freshness}
    />
  {/if}
  <Credentials {credentials} {freshness} {revoker} />
  {#if serving !== undefined}
    <Readout
      title={m.panel_served()}
      reads="served"
      prose={m.served_prose()}
      named={m.served_said()}
      readout={serving}
      {freshness}
    />
  {/if}
  {#if running !== undefined}
    <Readout
      title={m.panel_stack()}
      reads="stack"
      prose={m.stack_prose()}
      named={m.stack_said()}
      readout={running}
      {freshness}
    />
  {/if}
  {#if setUp !== undefined}
    <Readout
      title={m.panel_settled()}
      reads="settled"
      prose={m.settled_prose()}
      readout={setUp}
      {freshness}
    />
  {/if}

  {#if updater !== undefined}
    <Updates {updater} {freshness} />
  {/if}

  <Catalogue {catalogue} {provenance} {freshness} />
  <Wiring bind:this={wiringPanel} {wiring} {freshness} {filler} {called} />
  <Plugins {plugins} {freshness} {offering} {plugger} {waiting} {called} />
  <Copy {versions} {standing} {freshness} />
  {#if pairer !== undefined}
    <Pairing {pairer} {freshness} />
  {/if}
  {#if keyer !== undefined}
    <Keys {keyer} {freshness} />
    <Phones {keyer} {freshness} />
    <Woken {keyer} {freshness} />
    <Waking {values} {freshness} {valuer} waker={keyer.waker} />
  {/if}
  <Glossary {glossary} {freshness} {definer} />
</Board>
