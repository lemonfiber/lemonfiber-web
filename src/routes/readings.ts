/**
 * What the disk and settings screens are drawn from, asked for together.
 *
 * Each of the two screens is drawn from several readings that answer once, and
 * they are asked for at the same time on the way in and stamped together. The
 * screen is handed the set; one reading that could not be read says so in the
 * panel it feeds and leaves the rest drawn.
 */
import { problem, type Reading } from "@lemonfiber/sdk-ts";
import { asked, turnedAway, type Reaching } from "../api/asking";
import type { Alerts } from "../lib/alerts";
import type { Automations } from "../lib/automations";
import type { Boot } from "../lib/boot";
import type { Healing } from "../lib/healing";
import type { History } from "../lib/history";
import type { Survey } from "../lib/survey";
import type { Watcher } from "../lib/watcher";
import type { Notified } from "../lib/notifying";
import type { Served, Settled, Stack } from "../lib/machine";
import type { Catalogue, Provenance } from "../lib/catalogue";
import type { Configured } from "../lib/configured";
import type { Standing, Versions } from "../lib/copy";
import type { Cleanup } from "../lib/cleaned";
import type { Copying } from "../lib/copying";
import type { Inventory } from "../lib/credentials";
import type { Archives } from "../lib/kept";
import type { Leaving } from "../lib/leaving";
import type { Metrics } from "../lib/metrics";
import type { Dashboard } from "../lib/drawing";
import { isDashboardName } from "../lib/places";
import type { Reckoned } from "../lib/letting";
import type { Shared } from "../lib/shared";
import type { Subtitles } from "../lib/subtitled";
import type { Tuned } from "../lib/tuned";
import type { Plugins } from "../lib/plugins";
import type { PluginCatalogue } from "../lib/catalogued";
import type { Values } from "../lib/values";
import type { Diagnosis, Stack as Services } from "../lib/wire";
import type { Wiring } from "../lib/wiring";
import * as m from "../paraglide/messages.js";

/** What the checks screen is drawn from. */
export interface ChecksRead {
  /** What the checks found. */
  readonly diagnosis: Reading<Diagnosis>;
  /** Everything lemonfiber changed. */
  readonly history: Reading<History>;
  /** What is already on this machine that is not lemonfiber's. */
  readonly survey: Reading<Survey>;
  /** When this machine last started, and what the check after it came to. */
  readonly boot: Reading<Boot>;
  /** What watches the stack from outside it. */
  readonly watcher: Reading<Watcher>;
  /** The self-healing of stuck downloads. */
  readonly healing: Reading<Healing>;
  /** Each automation the stack runs, and whether it works. */
  readonly automations: Reading<Automations>;
  /** Where the metrics pipeline stands. */
  readonly metrics: Reading<Metrics>;
}

/** What the disk screen is drawn from, beside the figures the stream carries. */
export interface StorageRead {
  /** What the checks about the disk found. */
  readonly diagnosis: Reading<Diagnosis>;
  /** The backups kept. */
  readonly archives: Reading<Archives>;
  /** The disk accounting. */
  readonly space: Reading<Reckoned>;
  /** Where library cleanup stands, and the plan waiting for a yes. */
  readonly cleanup: Reading<Cleanup>;
  /** The backup or restore running now, or none. */
  readonly copying: Reading<Copying>;
  /** Each service, which one can be backed up alone. */
  readonly services: Reading<Services>;
}

/** What the settings screen is drawn from. */
export interface SettingsRead {
  /** The quality choice in force. */
  readonly quality: Reading<Tuned>;
  /** Where finding subtitles stands. */
  readonly subtitles: Reading<Subtitles>;
  /** Every setting lemonfiber keeps. */
  readonly settings: Reading<Configured>;
  /** How the line is shared. */
  readonly line: Reading<Shared>;
  /** Everything that leaves this machine. */
  readonly outbound: Reading<Leaving>;
  /** Every credential the stack holds, without values. */
  readonly credentials: Reading<Inventory>;
  /** The versions in play. */
  readonly versions: Reading<Versions>;
  /** Where this copy of lemonfiber stands against the newest release. */
  readonly standing: Reading<Standing>;
  /** What each service is for, and what the stack has dropped. */
  readonly catalogue: Reading<Catalogue>;
  /** How each service stands, with each mark on one. */
  readonly services: Reading<Services>;
  /** Where each service comes from. */
  readonly provenance: Reading<Provenance>;
  /** What the operator is told about. */
  readonly alerts: Reading<Alerts>;
  /** Where alerts go. */
  readonly notify: Reading<Notified>;
  /** How the console itself is served. */
  readonly served: Reading<Served>;
  /** How the stack runs without lemonfiber. */
  readonly stack: Reading<Stack>;
  /** What setup settled. */
  readonly settled: Reading<Settled>;
  /** What the stack wires to what. */
  readonly wiring: Reading<Wiring>;
  /** The plugins on this machine. */
  readonly plugins: Reading<Plugins>;
  /** What the plugin catalogue offers to install. */
  readonly offering: Reading<PluginCatalogue>;
  /** Every setting and secret the services read, without a secret's value. */
  readonly values: Reading<Values>;
}

/** A screen's readings, and whether any of them was turned away. */
export interface Answered<T> {
  /** The readings. */
  readonly read: T;
  /** Whether lemonfiber refused this run's key for any of them. */
  readonly refused: boolean;
}

/** Ask everything the checks screen is drawn from. */
export async function readChecks(
  reaching: Reaching,
): Promise<Answered<ChecksRead>> {
  const read = await Promise.all([
    asked(reaching, "checks", "doctor"),
    asked(reaching, "history", "history"),
    asked(reaching, "migration", "migration"),
    asked(reaching, "boot", "boot"),
    asked(reaching, "watcher", "watcher"),
    asked(reaching, "queue", "queue"),
    asked(reaching, "automations", "automations"),
    asked(reaching, "metrics", "metrics"),
  ]);
  const [
    diagnosis,
    history,
    survey,
    boot,
    watcher,
    healing,
    automations,
    metrics,
  ] = read;
  return {
    read: {
      diagnosis,
      history,
      survey,
      boot,
      watcher,
      healing,
      automations,
      metrics,
    },
    refused: turnedAway(...read),
  };
}

/** What a metrics dashboard's screen is drawn from. */
export interface DrawnRead {
  /** The dashboard, drawn over the range asked for. */
  readonly dashboard: Reading<Dashboard>;
  /** Where the metrics pipeline stands, which says how long the store keeps. */
  readonly metrics: Reading<Metrics>;
}

/**
 * Ask for one dashboard drawn over `range` whole seconds, or over the range
 * lemonfiber draws it over where none is asked for, with the pipeline's state.
 * A name no dashboard can have is refused as naming none, and nothing is asked.
 */
export async function readDrawn(
  reaching: Reaching,
  name: string,
  range: number | undefined,
): Promise<Answered<DrawnRead>> {
  if (!isDashboardName(name)) {
    const none: Reading<never> = {
      ok: false,
      problem: problem("missing", m.drawn_no_such()),
    };
    return { read: { dashboard: none, metrics: none }, refused: false };
  }
  const read = await Promise.all([
    asked(
      reaching,
      "metrics/dashboards/{name}",
      "metrics-dashboard",
      range === undefined ? { name } : { name, range },
    ),
    asked(reaching, "metrics", "metrics"),
  ]);
  const [dashboard, metrics] = read;
  return { read: { dashboard, metrics }, refused: turnedAway(...read) };
}

/** Ask everything the disk screen is drawn from. */
export async function readStorage(
  reaching: Reaching,
): Promise<Answered<StorageRead>> {
  const [diagnosis, archives, space, cleanup, copying, services] =
    await Promise.all([
      asked(reaching, "storage", "doctor"),
      asked(reaching, "backups", "archives"),
      asked(reaching, "space", "space"),
      asked(reaching, "cleanup", "cleanup"),
      asked(reaching, "copying", "copying"),
      asked(reaching, "services", "status"),
    ]);
  return {
    read: { diagnosis, archives, space, cleanup, copying, services },
    refused: turnedAway(diagnosis, archives, space, cleanup, copying, services),
  };
}

/** Ask everything the settings screen is drawn from. */
export async function readSettings(
  reaching: Reaching,
): Promise<Answered<SettingsRead>> {
  const read = await Promise.all([
    asked(reaching, "quality", "quality"),
    asked(reaching, "subtitles", "subtitles"),
    asked(reaching, "config", "config"),
    asked(reaching, "bandwidth", "bandwidth"),
    asked(reaching, "outbound", "outbound"),
    asked(reaching, "credentials", "credentials"),
    asked(reaching, "version", "version"),
    asked(reaching, "update", "self-update", { what: "self" }),
    asked(reaching, "catalogue", "catalogue"),
    asked(reaching, "provenance", "provenance"),
    asked(reaching, "alerts", "alerts"),
    asked(reaching, "wiring", "wiring"),
    asked(reaching, "plugins", "plugins"),
    asked(reaching, "settings", "settings"),
    asked(reaching, "notify", "notify"),
    asked(reaching, "served", "served"),
    asked(reaching, "stack", "stack"),
    asked(reaching, "settled", "settled"),
    asked(reaching, "plugins/catalogue", "plugin-catalogue"),
    asked(reaching, "services", "status"),
  ]);
  const [
    quality,
    subtitles,
    settings,
    line,
    outbound,
    credentials,
    versions,
    standing,
    catalogue,
    provenance,
    alerts,
    wiring,
    plugins,
    values,
    notify,
    served,
    stack,
    settled,
    offering,
    services,
  ] = read;
  return {
    read: {
      quality,
      subtitles,
      settings,
      line,
      outbound,
      credentials,
      versions,
      standing,
      catalogue,
      provenance,
      alerts,
      wiring,
      plugins,
      values,
      notify,
      served,
      stack,
      settled,
      offering,
      services,
    },
    refused: turnedAway(...read),
  };
}
