import {
  servedEncrypted,
  servedPlain,
  settledDone,
  shipped,
} from "../api/machines";
import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Settings from "./Settings.svelte";
import { configurer, everySetting, stagedChange } from "./configured";
import {
  curated,
  inForce,
  putQualityBack,
  readChoice,
  readCost,
  readHeld,
  readReapply,
  readSync,
  syncedCurators,
  tuner,
} from "./tuned";
import { made, pairer, read, repinned } from "./paired";
import { alerts } from "../api/alerting";
import { notified } from "../api/health";
import { wiring } from "../api/wirings";
import { filler, fillOffer } from "./fillings";
import {
  claimed,
  keyPreviewed,
  keyer,
  made as justMinted,
  phonePreviewed,
  previewRefused,
  previewUnnamed,
  unpaired,
  unwoken,
  wokenPreviewed,
} from "./keyings";
import { plugins } from "../api/installs";
import {
  installMade,
  installRead,
  installReadGranting,
  installReadWaiting,
  plugger,
  proveRead,
  removeRead,
  runRead,
  updateRead,
} from "./pluggings";
import { listed, refreshables } from "../api/proofs";
import { vocabulary } from "../api/vocabularies";
import { catalogue, provenance } from "../api/catalogues";
import { behind, versions } from "../api/copies";
import { values } from "../api/values";
import { clearMade, setRead, valuer } from "./valuings";
import { leaving } from "../api/leavings";
import { pausedRecord, planRecord, shared, sharer, updater } from "./lined";

const answered = { kind: "answered", secondsAgo: 6 } as const;

const notAnswering = {
  ok: false,
  problem: {
    kind: "unreachable",
    message: "lemonfiber is not answering. It may have been stopped.",
  },
} as const;

const meta = {
  title: "Surfaces/Settings",
  component: Settings,
  args: {
    quality: { ok: true, value: inForce },
    settings: { ok: true, value: everySetting },
    freshness: answered,
    tuner,
    configurer,
  },
} satisfies Meta<typeof Settings>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The quality in force, over a config edited by hand: each choice in the
 * stack's own terms, the one this machine would have to transcode marked, and
 * the recorded preset offered back.
 */
export const TheQualityInForce: Story = {};

/**
 * Putting the recorded preset back, read first: the file it would replace and
 * the lines that go and land, with the yes under that reading.
 */
export const ReadBeforeTheEditsGo: Story = {
  args: { tuner: { ...tuner, work: [readReapply] } },
};

/**
 * Holding each curator to the choice, read first: where each stands and what
 * it would create, change and remove, with the yes under that reading.
 */
export const ReadBeforeTheCuratorsChange: Story = {
  args: {
    quality: { ok: true, value: curated },
    tuner: { ...tuner, work: [readSync] },
  },
};

/** Each curator held to the choice, and what writing each came to. */
export const TheCuratorsHeldToIt: Story = {
  args: {
    quality: { ok: true, value: curated },
    tuner: { ...tuner, work: [syncedCurators] },
  },
};

/**
 * A choice of the maximum preset for movies, read first, with the yes under
 * what it would come to.
 */
export const AChoiceRead: Story = {
  args: { tuner: { ...tuner, work: [readChoice] } },
};

/**
 * A choice the stack held, because this machine would have to transcode it in
 * software, and a yes that says it is chosen anyway.
 */
export const AChoiceHeld: Story = {
  args: { tuner: { ...tuner, work: [readHeld] } },
};

/**
 * What fetching the library again would cost, read before the yes, with what
 * putting the recorded preset back replaced under it.
 */
export const WhatFetchingAgainWouldCost: Story = {
  args: { tuner: { ...tuner, work: [readCost, putQualityBack] } },
};

/** The reading did not answer, and says so in lemonfiber's words. */
export const NothingAnswered: Story = {
  args: { quality: notAnswering },
};

/**
 * Every setting, with a change that costs something staged under them: the
 * value in force against the one proposed, what it interrupts, what it does to
 * each library, and whether what is coming down is let finish first.
 */
export const WhatAChangeWouldCost: Story = {
  args: { configurer: { ...configurer, work: [stagedChange] } },
};

/**
 * Fresh pairing material for the companion app: the line to type, and the
 * short form of the certificate's fingerprint to check on the phone.
 */
export const PairingAPhone: Story = {
  args: { pairer: { ...pairer, work: [made] } },
};

/**
 * Replacing the certificate phones pin, read first: what it means for every
 * paired phone and for a browser, the phones paired again, and the yes that
 * asks for the operator password.
 */
export const ReplacingTheCertificate: Story = {
  args: { pairer: { ...pairer, work: [read, made] } },
};

/** The certificate replaced, and the new material drawn as its code at once. */
export const TheCertificateReplaced: Story = {
  args: { pairer: { ...pairer, work: [repinned, read, made] } },
};

/**
 * How the line is shared, with limits to declare, and the steps updating
 * would take, read and waiting for a yes.
 */
export const TheLineAndTheVersions: Story = {
  args: {
    line: { ok: true, value: shared },
    sharer,
    updater: { ...updater, work: [planRecord] },
  },
};

/**
 * Every download paused: one client stopped and one nobody reached, said in
 * the client's own words rather than read as paused.
 */
export const EveryDownloadPaused: Story = {
  args: {
    line: { ok: true, value: shared },
    sharer: { ...sharer, work: [pausedRecord] },
  },
};

/**
 * Everything that leaves this machine: lemonfiber's own requests, one allowed
 * and one switched off, and two services' requests, one with no record shipped
 * of what it reaches.
 */
export const WhatLeavesThisMachine: Story = {
  args: { outbound: { ok: true, value: leaving } },
};

/**
 * Every setting the services read: whose it is, what it holds or the default
 * it falls back on, the values it accepts and who reads it; the guard held
 * back until it is given its tunnel and key; and every secret, never its
 * value. Values are given or taken away from here.
 */
export const WhatTheServicesRead: Story = {
  args: { values: { ok: true, value: values }, valuer },
};

/**
 * Moving the guard's tunnel, read first: the move and its cost, what it
 * rewrites and restarts, what stays held back and the operator's own overlay,
 * labelled as nothing written yet, above a yes naming the reading.
 */
export const AChangeOfSettingsRead: Story = {
  args: {
    values: { ok: true, value: values },
    valuer: { ...valuer, work: [setRead] },
  },
};

/**
 * Countries taken away under their reading, with the stack stopped so nothing
 * restarted, said as lemonfiber said it.
 */
export const ASettingCleared: Story = {
  args: {
    values: { ok: true, value: values },
    valuer: { ...valuer, work: [clearMade] },
  },
};

/**
 * This copy of lemonfiber: the versions in play, a newer release out, and the
 * command the tool that installed it takes to move it.
 */
export const ANewerReleaseIsOut: Story = {
  args: {
    versions: { ok: true, value: versions },
    standing: { ok: true, value: behind },
  },
};

/**
 * What the stack holds: each service with what it is for, what going without
 * it costs and where it comes from, one the record of origins does not name,
 * and the services the stack dropped.
 */
export const WhatTheStackHolds: Story = {
  args: {
    catalogue: { ok: true, value: catalogue },
    provenance: { ok: true, value: provenance },
  },
};

/**
 * What the operator is told about: the quiet preset and what it means, one kind
 * of event always told and one never told.
 */
export const WhatYouAreToldAbout: Story = {
  args: { alerts: { ok: true, value: alerts } },
};

/**
 * What is wired to what: one ask filled outright, one reaching every
 * claimant, a contest nobody has settled, a choice made with a reason, a link
 * kept to a named service, and an ask nothing fills.
 */
export const WhatIsWiredToWhat: Story = {
  args: { wiring: { ok: true, value: wiring } },
};

/**
 * The plugins: one named, signed and from a source that still answers,
 * filling a capability in place of the stack's own; one its record says
 * little about.
 */
export const ThePlugins: Story = {
  args: { plugins: { ok: true, value: plugins } },
};

/**
 * The words lemonfiber explains: one with more to it, other services' words
 * for it and its own forms, and one said in a sentence.
 */
export const TheWordsExplained: Story = {
  args: { glossary: { ok: true, value: vocabulary } },
};

/**
 * Choosing what fills a capability: the choices there are to make, and what
 * choosing Jellyseerr for requests would come to, its yes standing under it.
 */
export const ChoosingWhatFills: Story = {
  args: {
    wiring: { ok: true, value: wiring },
    filler: { ...filler, work: [fillOffer] },
  },
};

/** The integration keys: three listed, the mint form, and nothing minted. */
export const IntegrationKeys: Story = {
  args: { keyer },
};

/** A key just minted, its secret shown once with its pin and address. */
export const AKeyJustMinted: Story = {
  args: { keyer: { ...keyer, minted: justMinted } },
};

/** A key just minted as a claim, its link shown once as text and as a code, and no secret. */
export const AKeyJustClaimed: Story = {
  args: { keyer: { ...keyer, claimed } },
};

/** The phones' hardware keys, just after one was revoked. */
export const APhoneKeyRevoked: Story = {
  args: { keyer: { ...keyer, phones: { ok: true, value: unpaired } } },
};

/** The phones' hardware keys, where the signed-in key may not keep them. */
export const PhoneKeysNotForAKey: Story = {
  args: {
    keyer: {
      ...keyer,
      phones: {
        ok: false,
        problem: {
          kind: "declined",
          message:
            "A key may not register, list or revoke device keys, whatever its scope.",
        },
      },
    },
  },
};

/** The phones that can be woken, just after one was removed. */
export const APhoneNoLongerWoken: Story = {
  args: { keyer: { ...keyer, woken: { ok: true, value: unwoken } } },
};

/** The phones that can be woken, where a removal was not carried out, in lemonfiber's words. */
export const APhoneNotRemoved: Story = {
  args: {
    keyer: {
      ...keyer,
      wokenSaid: "No push endpoint is named iphone",
    },
  },
};

/** The phones that can be woken, where none has asked to be. */
export const NoPhoneWoken: Story = {
  args: {
    keyer: {
      ...keyer,
      woken: { ok: true, value: { endpoints: [], rehearsed: false } },
    },
  },
};

/** The phones that can be woken, while their reading is on its way. */
export const PhonesWokenWaiting: Story = {
  args: { keyer: { ...keyer, woken: undefined } },
};

/** The phones that can be woken, where the signed-in key may not keep them. */
export const PhonesWokenNotForAKey: Story = {
  args: {
    keyer: {
      ...keyer,
      woken: {
        ok: false,
        problem: {
          kind: "declined",
          message:
            "A key may not register, list or remove push endpoints, whatever its scope.",
        },
      },
    },
  },
};

/** Revoking a key, previewed under its question, the yes still offered. */
export const AKeyRevokePreviewed: Story = {
  args: { keyer: { ...keyer, previewed: keyPreviewed } },
};

/** Revoking a phone's key, previewed under its question, the yes still offered. */
export const APhoneKeyRevokePreviewed: Story = {
  args: { keyer: { ...keyer, previewed: phonePreviewed } },
};

/** Revoking a phone's key, previewed and answered without naming it. */
export const APhoneKeyPreviewUnnamed: Story = {
  args: { keyer: { ...keyer, previewed: previewUnnamed } },
};

/** No longer waking a phone, previewed under its question, the yes still offered. */
export const APhoneRemovalPreviewed: Story = {
  args: { keyer: { ...keyer, previewed: wokenPreviewed } },
};

/** No longer waking a phone, its preview refused in lemonfiber's words, the yes still offered. */
export const APhoneRemovalPreviewRefused: Story = {
  args: { keyer: { ...keyer, previewed: previewRefused } },
};

/**
 * Installing a plugin, read whole before its yes: what it writes and reaches,
 * how it is proved, and a released value approved on its own switch.
 */
export const APluginRead: Story = {
  args: {
    plugins: { ok: true, value: plugins },
    plugger: { ...plugger, work: [installRead] },
  },
};

/** An update read as one account, under the plugin it updates. */
export const AnUpdateRead: Story = {
  args: {
    plugins: { ok: true, value: plugins },
    plugger: { ...plugger, work: [updateRead] },
  },
};

/** A removal read: what stops, and what it leaves with nothing filling it. */
export const ARemovalRead: Story = {
  args: {
    plugins: { ok: true, value: plugins },
    plugger: { ...plugger, work: [removeRead] },
  },
};

/**
 * The plugins with what the catalogue offers beneath them: the fetcher a
 * version behind the catalogue's, a plugin not installed here, and the recipe
 * the fetcher runs by name.
 */
export const ThePluginCatalogue: Story = {
  args: {
    plugins: { ok: true, value: refreshables },
    offering: { ok: true, value: listed },
    plugger,
  },
};

/** Proving a plugin again, read first: what it asks and what is kept against it. */
export const AProvingRead: Story = {
  args: {
    plugins: { ok: true, value: refreshables },
    plugger: { ...plugger, work: [proveRead] },
  },
};

/**
 * Running a recipe by name, read first: each call, a value it carries
 * approved on its own switch, and what it asks typed, a secret one hidden.
 */
export const ARecipeRunRead: Story = {
  args: {
    plugins: { ok: true, value: refreshables },
    plugger: { ...plugger, work: [runRead] },
  },
};

/**
 * An install a credential of another service would cross to, the credential
 * named by its setting, whose it is and what it would fill, approved on a
 * switch of its own that is off until turned on.
 */
export const APluginReadWithAGrant: Story = {
  args: {
    plugins: { ok: true, value: plugins },
    plugger: { ...plugger, work: [installReadGranting] },
  },
};

/**
 * An install that would leave its service held back until the operator gives
 * an account key and a language, each named and never a value, then how a
 * setting is given.
 */
export const APluginReadThatWouldWait: Story = {
  args: {
    plugins: { ok: true, value: plugins },
    plugger: { ...plugger, work: [installReadWaiting] },
  },
};

/** A plugin installed under its reading, every proof held. */
export const APluginInstalled: Story = {
  args: {
    plugins: { ok: true, value: plugins },
    plugger: { ...plugger, work: [installMade] },
  },
};

/**
 * Where alerts go: one way the operator chose, proven and hosted elsewhere,
 * that failed its last delivery and is being tried again, one a member chose
 * that is held until it is proven again, and a record that could not be read.
 */
export const WhereAlertsGo: Story = {
  args: { notify: { ok: true, value: notified } },
};

/**
 * How this machine stands: a console served encrypted, with its certificate's
 * fingerprint to compare, the words that start the stack without lemonfiber,
 * and what setup settled.
 */
export const HowThisMachineStands: Story = {
  args: {
    served: { ok: true, value: servedEncrypted },
    stack: { ok: true, value: shipped },
    settled: { ok: true, value: settledDone },
  },
};

/** A console served to the network without encryption: the alarm stands at the top. */
export const ReadableOnThePath: Story = {
  args: { served: { ok: true, value: servedPlain } },
};
