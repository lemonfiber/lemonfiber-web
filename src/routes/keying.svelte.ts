/**
 * Keeping integration keys: listing them, minting one, with its secret or as
 * a claim a program collects it with, and revoking one; and the phones'
 * hardware keys that prove the operator: listing them and revoking one; and the
 * phones that can be woken: listing them and removing one; and this browser's
 * own key: registering it, importing the authenticator metadata it is read
 * against, and proving a mint with it in place of the password; and this
 * browser woken by the stack, listed with the phones once it is registered.
 * Each of the three revocations can be previewed first, and the preview is
 * kept beside the question it was asked from until it is answered or left as
 * it is; the yes never waits for one.
 *
 * The one credential write this surface makes, and not an action: keys are
 * kept through routes of their own, so none of it goes through the desk the
 * actions do. Being turned away is passed on as every other refusal of the
 * key. A password is handed in for one mint and kept by nothing here. A secret
 * or a claim's link is held in memory only until the operator closes it, which
 * leaving the panel does too, and a reload, or leaving the console, loses it
 * with everything else this page holds.
 */
import type { Mint, Minting, Reading, RefusalCode } from "@lemonfiber/sdk-ts";
import {
  importingOf,
  provingOf,
  registeringOf,
  type Keyed,
} from "../api/browserkeys";
import type { Authenticating } from "../api/webauthn";
import { keyableHost } from "../lib/keyable";
import { listed } from "../lib/listed";
import { turnedAway, type Handing } from "../api/asking";
import {
  claimingOf,
  keysOf,
  mintingOf,
  phoneRevokingOf,
  phonesOf,
  revokingOf,
  wokenOf,
  wokenRemovingOf,
} from "../api/keying";
import type { Claimed, Listing, Minted } from "../lib/keys";
import type { BrowserKey, Phones } from "../lib/phones";
import { previewOf, type Previewed, type Revocation } from "../lib/previewed";
import * as m from "../paraglide/messages.js";
import { refusedBy, type Told } from "../lib/refused";
import type { Woken } from "../lib/woken";
import { Waking, type Waker } from "./waking.svelte";

/** One revocation asked for by name, or previewed where `dryRun` says so. */
interface Revoking<D extends Revocation> {
  readonly doing: D;
  readonly name: string;
  readonly dryRun?: boolean;
}

/** What the browser giving nothing comes to, as the panel says it. */
const failing = {
  declined: m.browser_declined,
  unanswered: m.browser_unanswered,
  unsignable: m.browser_unsignable,
} as const;

/** The refusals of a browser's registration that name the authenticator metadata. */
const METADATA_NAMED: ReadonlySet<RefusalCode | undefined> = new Set([
  "DEVICE-15",
  "DEVICE-16",
  "DEVICE-17",
  "DEVICE-18",
] as const);

/** One thing the keys panel asks for, named as the parity names it. */
export type KeyAsking =
  | { readonly doing: "key-list" }
  | { readonly doing: "key-mint"; readonly minting: Minting }
  | { readonly doing: "key-claim"; readonly minting: Minting }
  | Revoking<"key-revoke">
  | { readonly doing: "device-key-list" }
  | Revoking<"device-key-revoke">
  | { readonly doing: "push-endpoint-list" }
  | Revoking<"push-endpoint-remove">
  | {
      readonly doing: "device-key-register";
      readonly name: string;
      readonly password: string;
    }
  | {
      readonly doing: "device-key-metadata-import";
      readonly metadata: string;
      readonly password: string;
    }
  | {
      readonly doing: "device-key-challenge";
      readonly mint: Mint;
      readonly claim: boolean;
      readonly key: BrowserKey;
    };

/** Every request the keys panel makes. */
export const everyKeying: readonly KeyAsking["doing"][] = [
  "key-list",
  "key-mint",
  "key-claim",
  "key-revoke",
  "device-key-list",
  "device-key-revoke",
  "push-endpoint-list",
  "push-endpoint-remove",
  "device-key-register",
  "device-key-metadata-import",
  "device-key-challenge",
];

/** What the keys panel is handed to keep keys with. */
export interface Keyer {
  /** Every key, or why they could not be read. Nothing until asked. */
  readonly listing: Reading<Listing> | undefined;
  /** A key just minted, its secret held until it is closed. */
  readonly minted: Minted | undefined;
  /** A key just minted as a claim, its link held until it is closed. */
  readonly claimed: Claimed | undefined;
  /** Every phone's hardware key, or why they could not be read. Nothing until asked. */
  readonly phones: Reading<Phones> | undefined;
  /** Why the last revoke of a phone's key was not carried out, in lemonfiber's words. */
  readonly phoneSaid: Told | undefined;
  /** Every phone that can be woken, or why they could not be read. Nothing until asked. */
  readonly woken: Reading<Woken> | undefined;
  /** Why the last removal of a phone that can be woken was not carried out, in lemonfiber's words. */
  readonly wokenSaid: Told | undefined;
  /** Why the last mint or revoke was not carried out, in lemonfiber's words. */
  readonly said: Told | undefined;
  /** Whether this browser's key can be registered from where the console is reached. */
  readonly keyable: boolean;
  /** What registering this browser's key or importing metadata last came to, as a sentence. */
  readonly browserSaid: Told | undefined;
  /** Whether the last registration was refused for want of authenticator metadata. */
  readonly metadataNamed: boolean;
  /** What the last preview of a revocation answered, until it is answered or left as it is. */
  readonly previewed: Previewed | undefined;
  /** Whether a mint, a revoke or a preview is under way, which silences the controls. */
  readonly busy: boolean;
  /** What waking this browser asks for, and what came of it. */
  readonly waker: Waker;
  /** List the keys again, mint one, or revoke one. */
  readonly onask: (asking: KeyAsking) => void;
  /** Close the key or the claim just minted, dropping its secret or its link. */
  readonly onclose: () => void;
  /** Leave a revocation as it is, dropping what its preview answered. */
  readonly onleave: () => void;
}

/** The keys, a key just minted, and what the last write came to. */
export class Keying {
  listing = $state<Reading<Listing> | undefined>(undefined);
  minted = $state<Minted | undefined>(undefined);
  claimed = $state<Claimed | undefined>(undefined);
  phones = $state<Reading<Phones> | undefined>(undefined);
  said = $state<Told | undefined>(undefined);
  phoneSaid = $state<Told | undefined>(undefined);
  woken = $state<Reading<Woken> | undefined>(undefined);
  wokenSaid = $state<Told | undefined>(undefined);
  previewed = $state<Previewed | undefined>(undefined);
  browserSaid = $state<Told | undefined>(undefined);
  metadataNamed = $state(false);
  busy = $state(false);

  readonly #handing: Handing;
  readonly #waking: Waking;

  /** Which question a preview's answer is still kept for; leaving one moves it on. */
  #asked = 0;

  constructor(handing: Handing) {
    this.#handing = handing;
    this.#waking = new Waking(handing, () => this.readWoken());
  }

  /** This browser's authenticator, as the console holds it now. */
  #authenticator(): Authenticating | undefined {
    return this.#handing.reaching().authenticating;
  }

  /** The host this browser's key is made for, where one can be made here. */
  get #host(): string | undefined {
    if (this.#authenticator() === undefined) return undefined;
    return keyableHost(this.#handing.reaching().at);
  }

  /** Why a browser's asking was not carried out, as the sentence the panel shows. */
  #sentence(answer: Exclude<Keyed<unknown>, { ok: true }>): Told {
    if ("authenticator" in answer) return failing[answer.authenticator]();
    if (turnedAway(answer)) this.#handing.onrefused();
    return refusedBy(answer.problem);
  }

  /** Register this browser's key under `name`, then read the device keys again. */
  async register(name: string, password: string): Promise<void> {
    const host = this.#host;
    const authenticating = this.#authenticator();
    if (host === undefined || authenticating === undefined) return;
    this.busy = true;
    const answer = await registeringOf(
      this.#handing.reaching(),
      authenticating,
      host,
      name,
      password,
    );
    this.busy = false;
    this.metadataNamed =
      !answer.ok &&
      "problem" in answer &&
      METADATA_NAMED.has(answer.problem.code);
    this.browserSaid = answer.ok
      ? m.browser_registered({ name: answer.value.name })
      : this.#sentence(answer);
    if (answer.ok) await this.readPhones();
  }

  /** Import the authenticator metadata file as it was read, then read the device keys again. */
  async importMetadata(metadata: string, password: string): Promise<void> {
    this.busy = true;
    const answer = await importingOf(
      this.#handing.reaching(),
      metadata,
      password,
    );
    this.busy = false;
    if (!answer.ok) {
      this.browserSaid = this.#sentence(answer);
      return;
    }
    this.metadataNamed = false;
    const imported = m.metadata_imported({ serial: answer.value.serial });
    this.browserSaid =
      answer.value.revoked.length === 0
        ? imported
        : `${imported} ${m.metadata_revoked({ names: listed(answer.value.revoked) })}`;
    await this.readPhones();
  }

  /** Mint one key, or one as a claim, proved by this browser's key. */
  async prove(mint: Mint, claim: boolean, key: BrowserKey): Promise<void> {
    const host = this.#host;
    const authenticating = this.#authenticator();
    if (host === undefined || authenticating === undefined) return;
    this.busy = true;
    this.said = undefined;
    const proof = await provingOf(
      this.#handing.reaching(),
      authenticating,
      host,
      key,
      mint,
      claim,
    );
    this.busy = false;
    if (!proof.ok) {
      this.said = this.#sentence(proof);
      return;
    }
    const minting = { ...mint, ...proof.value };
    await (claim ? this.claim(minting) : this.mint(minting));
  }

  /** Take an answer, passing on a refused key. */
  #heard<T>(answer: Reading<T>): Reading<T> {
    if (turnedAway(answer)) this.#handing.onrefused();
    return answer;
  }

  /** Read every key, and every phone's hardware key and every phone that can be woken beside them. */
  async read(): Promise<void> {
    await Promise.all([this.readKeys(), this.readPhones(), this.readWoken()]);
  }

  /** Read every key. */
  async readKeys(): Promise<void> {
    this.listing = this.#heard(await keysOf(this.#handing.reaching()));
  }

  /** Read every phone's hardware key. */
  async readPhones(): Promise<void> {
    this.phones = this.#heard(await phonesOf(this.#handing.reaching()));
  }

  /** Read every phone that can be woken. */
  async readWoken(): Promise<void> {
    this.woken = this.#heard(await wokenOf(this.#handing.reaching()));
  }

  /** Mint one key, then read the keys again. */
  async mint(minting: Minting): Promise<void> {
    this.busy = true;
    this.said = undefined;
    const made = this.#heard(
      await mintingOf(this.#handing.reaching(), minting),
    );
    this.busy = false;
    if (!made.ok) {
      this.said = refusedBy(made.problem);
      return;
    }
    this.claimed = undefined;
    this.minted = made.value;
    await this.readKeys();
  }

  /** Mint one key as a claim, then read the keys again. */
  async claim(minting: Minting): Promise<void> {
    this.busy = true;
    this.said = undefined;
    const made = this.#heard(
      await claimingOf(this.#handing.reaching(), minting),
    );
    this.busy = false;
    if (!made.ok) {
      this.said = refusedBy(made.problem);
      return;
    }
    this.minted = undefined;
    this.claimed = made.value;
    await this.readKeys();
  }

  /**
   * Revoke one key, taking the keys as they now stand, or preview revoking it.
   * An answer lemonfiber did not give as a preview is the revocation itself.
   */
  async revoke(name: string, dryRun = false): Promise<void> {
    this.busy = true;
    this.said = undefined;
    const asked = this.#ask();
    const left = this.#heard(
      await revokingOf(this.#handing.reaching(), name, dryRun),
    );
    this.busy = false;
    if (
      dryRun &&
      this.#kept(
        asked,
        previewOf("key-revoke", name, left, (one) => one.revoked),
      )
    ) {
      return;
    }
    if (left.ok) this.listing = left;
    else this.said = refusedBy(left.problem);
  }

  /** Revoke one phone's hardware key, taking them as they now stand, or preview revoking it. */
  async revokePhone(name: string, dryRun = false): Promise<void> {
    this.busy = true;
    this.phoneSaid = undefined;
    const asked = this.#ask();
    const left = this.#heard(
      await phoneRevokingOf(this.#handing.reaching(), name, dryRun),
    );
    this.busy = false;
    if (
      dryRun &&
      this.#kept(
        asked,
        previewOf("device-key-revoke", name, left, (one) => one.revoked),
      )
    ) {
      return;
    }
    if (left.ok) this.phones = left;
    else this.phoneSaid = refusedBy(left.problem);
  }

  /** Stop waking one phone, taking them as they now stand, or preview removing it. */
  async removeWoken(name: string, dryRun = false): Promise<void> {
    this.busy = true;
    this.wokenSaid = undefined;
    const asked = this.#ask();
    const left = this.#heard(
      await wokenRemovingOf(this.#handing.reaching(), name, dryRun),
    );
    this.busy = false;
    if (
      dryRun &&
      this.#kept(
        asked,
        previewOf("push-endpoint-remove", name, left, (one) => one.removed),
      )
    ) {
      return;
    }
    if (left.ok) this.woken = left;
    else this.wokenSaid = refusedBy(left.problem);
  }

  /** Carry out one asking. */
  async ask(asking: KeyAsking): Promise<void> {
    switch (asking.doing) {
      case "key-list":
        await this.readKeys();
        return;
      case "key-mint":
        await this.mint(asking.minting);
        return;
      case "key-claim":
        await this.claim(asking.minting);
        return;
      case "key-revoke":
        await this.revoke(asking.name, asking.dryRun === true);
        return;
      case "device-key-list":
        await this.readPhones();
        return;
      case "device-key-revoke":
        await this.revokePhone(asking.name, asking.dryRun === true);
        return;
      case "push-endpoint-list":
        await this.readWoken();
        return;
      case "push-endpoint-remove":
        await this.removeWoken(asking.name, asking.dryRun === true);
        return;
      case "device-key-register":
        await this.register(asking.name, asking.password);
        return;
      case "device-key-metadata-import":
        await this.importMetadata(asking.metadata, asking.password);
        return;
      case "device-key-challenge":
        await this.prove(asking.mint, asking.claim, asking.key);
        return;
    }
  }

  /** Close the key or the claim just minted. */
  close(): void {
    this.minted = undefined;
    this.claimed = undefined;
  }

  /** Drop what the last preview answered, and any preview still under way. */
  leave(): void {
    this.#ask();
  }

  /** Start a new question, dropping what any earlier preview answered or will answer. */
  #ask(): number {
    this.previewed = undefined;
    this.#asked += 1;
    return this.#asked;
  }

  /**
   * Keep a preview's answer where it is still the question asked, and say
   * whether the answer was a preview at all.
   */
  #kept(asked: number, preview: Previewed | undefined): boolean {
    if (preview === undefined) return false;
    if (asked === this.#asked) this.previewed = preview;
    return true;
  }

  /** What the keys panel is handed. */
  get keyer(): Keyer {
    return {
      listing: this.listing,
      minted: this.minted,
      claimed: this.claimed,
      phones: this.phones,
      said: this.said,
      keyable: this.#host !== undefined,
      browserSaid: this.browserSaid,
      metadataNamed: this.metadataNamed,
      phoneSaid: this.phoneSaid,
      woken: this.woken,
      wokenSaid: this.wokenSaid,
      previewed: this.previewed,
      busy: this.busy,
      waker: this.#waking.waker,
      onask: (asking) => {
        void this.ask(asking);
      },
      onclose: () => {
        this.close();
      },
      onleave: () => {
        this.leave();
      },
    };
  }
}
