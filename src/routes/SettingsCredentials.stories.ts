import type { Meta, StoryObj } from "@storybook/svelte-vite";
import Settings from "./Settings.svelte";
import { certified, yoursInventory } from "../api/credentials";
import { inForce } from "../api/qualities";
import {
  giveYoursRead,
  replaceMade,
  replaceRead,
  revokeMade,
  revokeRead,
  revoker,
} from "./revokings";

const answered = { kind: "answered", secondsAgo: 6 } as const;

/**
 * The settings screen with every credential the stack holds, where each grant
 * can be ended and the internal certificate replaced. The rest of the screen
 * stands as it does live.
 */
const meta = {
  title: "Surfaces/Settings/Credentials",
  component: Settings,
  args: {
    quality: { ok: true, value: inForce },
    freshness: answered,
    credentials: { ok: true, value: certified },
    revoker,
  },
} satisfies Meta<typeof Settings>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Every credential the stack holds, with no value among them, each grant of one
 * to a plugin beside it, and what keeping them in files protects against and
 * what it does not.
 */
export const EveryCredential: Story = {};

/**
 * A grant of the operator's own Usenet password waiting, said as theirs by its
 * name with why the plugin's service is not handed it and offered for
 * granting, and one of their indexer key the read does not list, by its
 * setting.
 */
export const YoursWaiting: Story = {
  args: { credentials: { ok: true, value: yoursInventory } },
};

/**
 * Granting the operator's own Usenet password, read first: what it gives and
 * that the next seed hands it to the plugin's service that fills Usenet.
 */
export const YoursGrantRead: Story = {
  args: {
    credentials: { ok: true, value: yoursInventory },
    revoker: { ...revoker, work: [giveYoursRead] },
  },
};

/**
 * Ending a plugin's grant, read first: the grant it would end and what would
 * restart, labelled as nothing ended yet, above a yes naming the reading.
 */
export const AGrantRead: Story = {
  args: { revoker: { ...revoker, work: [revokeRead] } },
};

/**
 * A grant ended under its reading: what restarted, that the plugin stays
 * installed, and that rotating the credential takes back a value already
 * handed.
 */
export const AGrantEnded: Story = {
  args: { revoker: { ...revoker, work: [revokeMade] } },
};

/**
 * Replacing the media server's internal certificate, read first: what a real
 * run does and where the certificate written over is kept, labelled as nothing
 * replaced yet, above a yes naming the reading.
 */
export const ACertificateReplaceRead: Story = {
  args: { revoker: { ...revoker, work: [replaceRead] } },
};

/** The internal certificate replaced under its reading, and handed on. */
export const ACertificateReplaced: Story = {
  args: { revoker: { ...revoker, work: [replaceMade] } },
};
