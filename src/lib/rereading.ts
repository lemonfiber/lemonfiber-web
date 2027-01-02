/**
 * Which screen's reading a finished piece of work changed.
 *
 * A repair carried out or put back changes what the checks would find. A backup
 * written, a download let go, room taken back, or anything taken off the disk,
 * changes the disk screen. The quality choice put back, subtitles fetched or
 * their wiring proved, a setting changed, the line declared or a service chosen
 * to fill a capability changes the settings screen. An account offered or a request ruled on changes
 * the household. A command kept running or taken back changes the overview.
 * A secret entered changes the services held back, which the overview and the
 * settings screen each list, so the one it was entered on is read again.
 * Each of those is read again, and anything else changed no reading.
 */
import type { Came } from "./came";
import { changedTheSettings } from "./configuring";
import { changedTheHosting } from "./hosting";
import { changedTheChecks } from "./mending";
import { changedTheDisk } from "./removing";
import { changedByReclaiming } from "./reclaiming";
import { changedByCleaning, unapplied } from "./cleaning";
import { changedByFilling } from "./filling";
import { changedByPlugging } from "./plugging";
import { changedByRevoking } from "./revoking";
import { changedByValuing } from "./valuing";
import { changedByEntering } from "./entering";
import { changedByMoving } from "./moving";
import { changedBySeeding } from "./seeding";
import type { Place } from "./places";
import type { Work } from "./work";
import { changedTheLine } from "./sharing";
import { changedTheHousehold, leftTheHouseholdUnsure } from "./tending";
import { changedTheQuality } from "./tuning";
import { changedTheSubtitles } from "./subtitling";
import { changedTheBackups } from "./upkeep";

/** Each change, and the screen whose reading it changed. */
const CHANGES: readonly (readonly [(came: Came) => boolean, Place])[] = [
  [changedTheChecks, "checks"],
  [changedTheBackups, "storage"],
  [changedTheDisk, "storage"],
  [changedBySeeding, "storage"],
  [changedByReclaiming, "storage"],
  [changedByCleaning, "storage"],
  [changedTheQuality, "settings"],
  [changedTheSubtitles, "settings"],
  [changedTheSettings, "settings"],
  [changedTheLine, "settings"],
  [changedByFilling, "settings"],
  [changedByPlugging, "settings"],
  [changedByRevoking, "settings"],
  [changedByValuing, "settings"],
  [changedByMoving, "checks"],
  [changedTheHousehold, "requests"],
  [changedTheHosting, "overview"],
];

/** The screen whose reading what a piece of work came to changed, if any. */
export function placeChangedBy(came: Came): Place | undefined {
  return CHANGES.find(([changed]) => changed(came))?.[1];
}

/** The screens that list the services held back. */
const HOLDING: ReadonlySet<Place> = new Set(["overview", "settings"]);

/**
 * The screen to read again once a piece of work ended, standing at `at`:
 * where a secret was entered on a screen listing the services held back, that
 * screen, and otherwise the screen whose reading it changed, if any.
 */
export function placeReadAgain(came: Came, at: Place): Place | undefined {
  return changedByEntering(came) && HOLDING.has(at) ? at : placeChangedBy(came);
}

/**
 * The screen to read again once a piece of work ended with no answer to go by:
 * the disk screen after a cleanup plan that was not applied, and the household
 * after a new way in that was refused, which may have changed it all the same.
 */
function placeLeftUnsure(record: Work): Place | undefined {
  if (unapplied(record)) return "storage";
  return leftTheHouseholdUnsure(record) ? "requests" : undefined;
}

/** The screen to read again once `record` ended, standing at `at`, if any. */
export function placeToRead(record: Work, at: Place): Place | undefined {
  return record.at === "done"
    ? placeReadAgain(record.came, at)
    : placeLeftUnsure(record);
}
